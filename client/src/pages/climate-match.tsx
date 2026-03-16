import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { DataError } from "@/components/data-error";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
} from "recharts";
import { MonthlyTemperature, monthNames } from "@shared/schema";
import { Heart, MapPin, Search, ChevronDown, ChevronUp, Download, Link2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { convertTemp, convertFromDisplay, downloadCsv } from "@/lib/temperature";
import { classifyKoppen } from "@/lib/koppen";
import { fetchWithConcurrency } from "@/lib/rate-limiter";
import { useLocation } from "wouter";

interface CityCandidate {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

const SAMPLE_CITIES: CityCandidate[] = [
  { name: "New York", country: "United States", admin1: "New York", latitude: 40.7128, longitude: -74.006 },
  { name: "Los Angeles", country: "United States", admin1: "California", latitude: 34.0522, longitude: -118.2437 },
  { name: "Chicago", country: "United States", admin1: "Illinois", latitude: 41.8781, longitude: -87.6298 },
  { name: "Miami", country: "United States", admin1: "Florida", latitude: 25.7617, longitude: -80.1918 },
  { name: "Denver", country: "United States", admin1: "Colorado", latitude: 39.7392, longitude: -104.9903 },
  { name: "Seattle", country: "United States", admin1: "Washington", latitude: 47.6062, longitude: -122.3321 },
  { name: "Phoenix", country: "United States", admin1: "Arizona", latitude: 33.4484, longitude: -112.074 },
  { name: "Portland", country: "United States", admin1: "Oregon", latitude: 45.5152, longitude: -122.6784 },
  { name: "San Francisco", country: "United States", admin1: "California", latitude: 37.7749, longitude: -122.4194 },
  { name: "Austin", country: "United States", admin1: "Texas", latitude: 30.2672, longitude: -97.7431 },
  { name: "Boston", country: "United States", admin1: "Massachusetts", latitude: 42.3601, longitude: -71.0589 },
  { name: "Nashville", country: "United States", admin1: "Tennessee", latitude: 36.1627, longitude: -86.7816 },
  { name: "London", country: "United Kingdom", latitude: 51.5074, longitude: -0.1278 },
  { name: "Paris", country: "France", latitude: 48.8566, longitude: 2.3522 },
  { name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { name: "Sydney", country: "Australia", admin1: "New South Wales", latitude: -33.8688, longitude: 151.2093 },
  { name: "Berlin", country: "Germany", latitude: 52.52, longitude: 13.405 },
  { name: "Barcelona", country: "Spain", latitude: 41.3874, longitude: 2.1686 },
  { name: "Toronto", country: "Canada", admin1: "Ontario", latitude: 43.6532, longitude: -79.3832 },
  { name: "Vancouver", country: "Canada", admin1: "British Columbia", latitude: 49.2827, longitude: -123.1207 },
  { name: "Singapore", country: "Singapore", latitude: 1.3521, longitude: 103.8198 },
  { name: "Dubai", country: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708 },
  { name: "Bangkok", country: "Thailand", latitude: 13.7563, longitude: 100.5018 },
  { name: "Mexico City", country: "Mexico", latitude: 19.4326, longitude: -99.1332 },
  { name: "Buenos Aires", country: "Argentina", latitude: -34.6037, longitude: -58.3816 },
  { name: "Cape Town", country: "South Africa", latitude: -33.9249, longitude: 18.4241 },
  { name: "Lisbon", country: "Portugal", latitude: 38.7223, longitude: -9.1393 },
  { name: "Athens", country: "Greece", latitude: 37.9838, longitude: 23.7275 },
  { name: "Stockholm", country: "Sweden", latitude: 59.3293, longitude: 18.0686 },
  { name: "Mumbai", country: "India", latitude: 19.076, longitude: 72.8777 },
];

function comfortScore(temp: number, min: number, max: number): number {
  if (temp >= min && temp <= max) return 100;
  const ideal = (min + max) / 2;
  const tolerance = (max - min) / 2;
  const deviation = Math.abs(temp - ideal) - tolerance;
  const sigma = Math.max(tolerance * 0.5, 1);
  return Math.exp(-0.5 * (deviation / sigma) ** 2) * 100;
}

function consistencyBonus(temps: MonthlyTemperature[], summerMin: number, summerMax: number, winterMin: number, winterMax: number): number {
  const summerMonths = [4, 5, 6, 7, 8];
  const winterMonths = [10, 11, 0, 1, 2];
  let inRange = 0;
  let total = summerMonths.length + winterMonths.length;

  summerMonths.forEach((i) => {
    const avg = temps[i]?.average ?? 0;
    if (avg >= summerMin && avg <= summerMax) inRange++;
  });
  winterMonths.forEach((i) => {
    const avg = temps[i]?.average ?? 0;
    if (avg >= winterMin && avg <= winterMax) inRange++;
  });

  return (inRange / total) * 10;
}

interface MatchResult {
  city: CityCandidate;
  temperatures: MonthlyTemperature[];
  score: number;
  summerAvg: number;
  winterAvg: number;
}

export default function ClimateMatch() {
  const [location, setLocation] = useLocation();
  const urlParams = new URLSearchParams(location.split("?")[1] ?? "");
  const unitFromUrl = urlParams.get("unit");

  const sMinFromUrl = urlParams.get("sMin");
  const sMaxFromUrl = urlParams.get("sMax");
  const wMinFromUrl = urlParams.get("wMin");
  const wMaxFromUrl = urlParams.get("wMax");

  const [isFahrenheit, setIsFahrenheit] = useState(unitFromUrl === "C" ? false : true);
  const [summerRange, setSummerRange] = useState<[number, number]>([
    sMinFromUrl ? Number(sMinFromUrl) : 70,
    sMaxFromUrl ? Number(sMaxFromUrl) : 85,
  ]);
  const [winterRange, setWinterRange] = useState<[number, number]>([
    wMinFromUrl ? Number(wMinFromUrl) : 32,
    wMaxFromUrl ? Number(wMaxFromUrl) : 50,
  ]);
  const [hasSearched, setHasSearched] = useState(false);
  const [expandedCity, setExpandedCity] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);

  const updateUrl = useCallback((fahrenheit: boolean) => {
    const p = new URLSearchParams();
    p.set("unit", fahrenheit ? "F" : "C");
    setLocation(`/climate-match?${p.toString()}`, { replace: true });
  }, [setLocation]);

  const handleCopyLink = useCallback(() => {
    const url = new URL(window.location.href);
    const p = new URLSearchParams();
    p.set("unit", isFahrenheit ? "F" : "C");
    p.set("sMin", summerRange[0].toString());
    p.set("sMax", summerRange[1].toString());
    p.set("wMin", winterRange[0].toString());
    p.set("wMax", winterRange[1].toString());
    url.search = p.toString();
    navigator.clipboard.writeText(url.toString());
  }, [isFahrenheit, summerRange, winterRange]);

  const { data: cityResults = [], isLoading, error, refetch } = useQuery<MatchResult[]>({
    queryKey: ["climate-match", summerRange[0], summerRange[1], winterRange[0], winterRange[1], isFahrenheit],
    queryFn: async () => {
      setScanProgress(0);
      const summerMinC = convertFromDisplay(summerRange[0], isFahrenheit);
      const summerMaxC = convertFromDisplay(summerRange[1], isFahrenheit);
      const winterMinC = convertFromDisplay(winterRange[0], isFahrenheit);
      const winterMaxC = convertFromDisplay(winterRange[1], isFahrenheit);

      const tasks = SAMPLE_CITIES.map((city) => async (): Promise<MatchResult | null> => {
        try {
          const params = new URLSearchParams({
            latitude: city.latitude.toString(),
            longitude: city.longitude.toString(),
            decade: "2020s",
          });
          const response = await fetch(`/api/temperature?${params}`);
          if (!response.ok) {
              if (response.status === 429) throw new Error("429: Rate limit exceeded");
              return null;
            }
          const temperatures: MonthlyTemperature[] = await response.json();

          const summerMonths = [5, 6, 7];
          const winterMonths = [11, 0, 1];
          const summerAvg = summerMonths.reduce((a, i) => a + temperatures[i].average, 0) / 3;
          const winterAvg = winterMonths.reduce((a, i) => a + temperatures[i].average, 0) / 3;

          const summerScore = comfortScore(summerAvg, summerMinC, summerMaxC);
          const winterScore = comfortScore(winterAvg, winterMinC, winterMaxC);
          const bonus = consistencyBonus(temperatures, summerMinC, summerMaxC, winterMinC, winterMaxC);
          const score = Math.max(0, Math.min(100, Math.round((summerScore + winterScore) / 2 + bonus)));

          return {
            city,
            temperatures,
            score,
            summerAvg: convertTemp(summerAvg, isFahrenheit),
            winterAvg: convertTemp(winterAvg, isFahrenheit),
          };
        } catch {
          return null;
        }
      });

      const results = await fetchWithConcurrency(
        tasks,
        5,
        100,
        (completed, total) => setScanProgress(Math.round((completed / total) * 100))
      );

      return (results.filter((r): r is MatchResult => r !== null))
        .sort((a, b) => b.score - a.score);
    },
    enabled: false,
    staleTime: 0,
  });

  const handleSearch = () => {
    setHasSearched(true);
    refetch();
  };

  const handleExportCsv = useCallback(() => {
    if (cityResults.length === 0) return;
    const u = isFahrenheit ? "F" : "C";
    const header = `Rank,City,Country,Score (%),Summer Avg (°${u}),Winter Avg (°${u})`;
    const rows = cityResults.map((r, i) =>
      `${i + 1},"${r.city.name}","${r.city.country}",${r.score},${r.summerAvg},${r.winterAvg}`
    );
    const csv = [header, ...rows].join("\n");
    downloadCsv("climate_match_results.csv", csv);
  }, [cityResults, isFahrenheit]);

  const unit = isFahrenheit ? "F" : "C";

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return "Excellent";
    if (score >= 75) return "Great";
    if (score >= 50) return "Good";
    if (score >= 25) return "Fair";
    return "Poor";
  };

  return (
    <div className="h-[calc(100vh-49px)] flex flex-col">
      <div className="p-4 pb-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">Climate Match</h1>
            <p className="text-sm text-muted-foreground">
              Find cities that match your ideal temperature preferences
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyLink}
              data-testid="button-copy-link"
              title="Copy shareable link"
            >
              <Link2 className="w-3.5 h-3.5 mr-1" />
              Copy Link
            </Button>
            <Button
              size="sm"
              variant={isFahrenheit ? "default" : "secondary"}
              onClick={() => {
                if (!isFahrenheit) {
                  setSummerRange([
                    Math.round(summerRange[0] * 9 / 5 + 32),
                    Math.round(summerRange[1] * 9 / 5 + 32),
                  ]);
                  setWinterRange([
                    Math.round(winterRange[0] * 9 / 5 + 32),
                    Math.round(winterRange[1] * 9 / 5 + 32),
                  ]);
                  setIsFahrenheit(true);
                  updateUrl(true);
                }
              }}
              data-testid="button-unit-f"
            >
              °F
            </Button>
            <Button
              size="sm"
              variant={!isFahrenheit ? "default" : "secondary"}
              onClick={() => {
                if (isFahrenheit) {
                  setSummerRange([
                    Math.round((summerRange[0] - 32) * 5 / 9),
                    Math.round((summerRange[1] - 32) * 5 / 9),
                  ]);
                  setWinterRange([
                    Math.round((winterRange[0] - 32) * 5 / 9),
                    Math.round((winterRange[1] - 32) * 5 / 9),
                  ]);
                  setIsFahrenheit(false);
                  updateUrl(false);
                }
              }}
              data-testid="button-unit-c"
            >
              °C
            </Button>
          </div>
        </div>

        <Card className="p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-medium">Ideal Summer Temperature</span>
                <span className="text-sm text-muted-foreground font-mono">
                  {summerRange[0]}°{unit} – {summerRange[1]}°{unit}
                </span>
              </div>
              <Slider
                data-testid="slider-summer"
                value={summerRange}
                onValueChange={(v) => setSummerRange(v as [number, number])}
                min={isFahrenheit ? 40 : 5}
                max={isFahrenheit ? 120 : 49}
                step={1}
              />
              <p className="text-xs text-muted-foreground">
                Jun / Jul / Aug average you prefer
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-sm font-medium">Ideal Winter Temperature</span>
                <span className="text-sm text-muted-foreground font-mono">
                  {winterRange[0]}°{unit} – {winterRange[1]}°{unit}
                </span>
              </div>
              <Slider
                data-testid="slider-winter"
                value={winterRange}
                onValueChange={(v) => setWinterRange(v as [number, number])}
                min={isFahrenheit ? -20 : -29}
                max={isFahrenheit ? 80 : 27}
                step={1}
              />
              <p className="text-xs text-muted-foreground">
                Dec / Jan / Feb average you prefer
              </p>
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            <Button
              onClick={handleSearch}
              disabled={isLoading}
              data-testid="button-find-matches"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  Scanning cities...
                </span>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Find My Climate Match
                </>
              )}
            </Button>
          </div>

          {isLoading && (
            <div className="mt-3 space-y-1">
              <div className="w-full bg-muted rounded-full h-1.5">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                  data-testid="progress-scan"
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Scanning {Math.round(scanProgress * SAMPLE_CITIES.length / 100)} of {SAMPLE_CITIES.length} cities...
              </p>
            </div>
          )}
        </Card>
      </div>

      {!hasSearched && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md space-y-3">
            <Heart className="w-12 h-12 text-muted-foreground mx-auto" />
            <h2 className="text-lg font-semibold">Find your weather twin city</h2>
            <p className="text-sm text-muted-foreground">
              Set your ideal summer and winter temperature ranges above, then hit "Find My Climate Match."
              We'll scan {SAMPLE_CITIES.length} cities worldwide and rank them by how well they match your preferences.
            </p>
          </div>
        </div>
      )}

      {hasSearched && error && (
        <div className="flex-1 flex items-center justify-center">
          <DataError error={error as Error} onRetry={() => refetch()} />
        </div>
      )}

      {hasSearched && !error && (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {isLoading && (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-[80px] w-full" />
                ))}
              </div>
            )}

            {!isLoading && cityResults.length > 0 && (
              <>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <p className="text-sm text-muted-foreground">
                    {cityResults.filter((r) => r.score >= 50).length} of {cityResults.length} cities match your preferences
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleExportCsv}
                    data-testid="button-export-csv"
                  >
                    <Download className="w-3 h-3 mr-1" />
                    Export CSV
                  </Button>
                </div>

                {cityResults.map((result, index) => {
                  const koppen = classifyKoppen(result.temperatures);
                  return (
                    <Card key={result.city.name} className="overflow-visible">
                      <button
                        type="button"
                        className="w-full p-3 flex items-center gap-3 text-left hover-elevate"
                        onClick={() => setExpandedCity(expandedCity === result.city.name ? null : result.city.name)}
                        data-testid={`button-result-${index}`}
                      >
                        <div className="flex items-center justify-center w-8 h-8 rounded-md bg-muted text-sm font-bold shrink-0">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{result.city.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {result.city.admin1 ? `${result.city.admin1}, ` : ""}{result.city.country}
                            </span>
                            <Badge
                              variant="secondary"
                              className="text-[10px] px-1 py-0"
                              style={{ borderColor: koppen.color, color: koppen.color }}
                            >
                              {koppen.code} · {koppen.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                            <span>Summer: {result.summerAvg}°{unit}</span>
                            <span>Winter: {result.winterAvg}°{unit}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <p className={`text-lg font-bold ${getScoreColor(result.score)}`}>
                              {result.score}%
                            </p>
                            <p className="text-xs text-muted-foreground">{getScoreLabel(result.score)}</p>
                          </div>
                          {expandedCity === result.city.name ? (
                            <ChevronUp className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </button>

                      {expandedCity === result.city.name && (
                        <div className="p-3 pt-0 border-t border-border mt-1">
                          <div className="h-[200px] mt-3">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart
                                data={monthNames.map((month, i) => ({
                                  month,
                                  temp: convertTemp(result.temperatures[i].average, isFahrenheit),
                                }))}
                                margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                                <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={{ stroke: "hsl(var(--border))" }} />
                                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={{ stroke: "hsl(var(--border))" }} tickFormatter={(v) => `${v}°`} />
                                <ReferenceArea
                                  y1={summerRange[0]}
                                  y2={summerRange[1]}
                                  fill="#22c55e"
                                  fillOpacity={0.08}
                                  label={{ value: "Summer ideal", fill: "hsl(var(--muted-foreground))", fontSize: 10, position: "insideTopRight" }}
                                />
                                <ReferenceArea
                                  y1={winterRange[0]}
                                  y2={winterRange[1]}
                                  fill="#3b82f6"
                                  fillOpacity={0.08}
                                  label={{ value: "Winter ideal", fill: "hsl(var(--muted-foreground))", fontSize: 10, position: "insideTopRight" }}
                                />
                                <Line
                                  type="monotone"
                                  dataKey="temp"
                                  stroke="hsl(var(--primary))"
                                  strokeWidth={2}
                                  dot={{ r: 3, fill: "hsl(var(--primary))" }}
                                />
                                <Tooltip
                                  contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "8px" }}
                                  formatter={(value: number) => [`${value}°${unit}`, "Avg Temp"]}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            Shaded areas show your preferred temperature ranges. The line shows {result.city.name}'s actual monthly averages (2020s).
                            <span className="ml-1 font-medium" style={{ color: koppen.color }}>
                              {koppen.label} climate — {koppen.description}.
                            </span>
                          </p>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
