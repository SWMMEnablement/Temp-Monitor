import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { CitySearch } from "@/components/city-search";
import { UnitToggle } from "@/components/unit-toggle";
import { DataError } from "@/components/data-error";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine,
} from "recharts";
import { CitySearchResult, MonthlyTemperature, monthNames, decades } from "@shared/schema";
import { Thermometer, Building, TreePine, ArrowRight, Info, Download, Link2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { convertTemp, downloadCsv } from "@/lib/temperature";
import { classifyKoppen } from "@/lib/koppen";
import { useLocation } from "wouter";

interface LocationData {
  city: CitySearchResult;
  temperatures: MonthlyTemperature[];
}

interface CityPair {
  urban: CitySearchResult;
  rural: CitySearchResult;
  label: string;
}

const DEFAULT_URBAN: CitySearchResult = {
  id: 1880252, name: "Singapore", latitude: 1.2897, longitude: 103.8501, country: "Singapore",
};

const DEFAULT_RURAL: CitySearchResult = {
  id: 3413829, name: "Reykjavik", latitude: 64.1355, longitude: -21.8954, country: "Iceland",
};

const SUGGESTED_PAIRS: CityPair[] = [
  {
    label: "NYC vs. Hudson Valley",
    urban: { id: 5128581, name: "New York", latitude: 40.7143, longitude: -74.006, country: "United States", admin1: "New York" },
    rural: { id: 5110077, name: "Beacon", latitude: 41.5048, longitude: -73.9696, country: "United States", admin1: "New York" },
  },
  {
    label: "Phoenix vs. Wickenburg",
    urban: { id: 5308655, name: "Phoenix", latitude: 33.4484, longitude: -112.074, country: "United States", admin1: "Arizona" },
    rural: { id: 5318313, name: "Wickenburg", latitude: 33.9686, longitude: -112.7296, country: "United States", admin1: "Arizona" },
  },
  {
    label: "London vs. Canterbury",
    urban: { id: 2643743, name: "London", latitude: 51.5074, longitude: -0.1278, country: "United Kingdom" },
    rural: { id: 2653877, name: "Canterbury", latitude: 51.28, longitude: 1.08, country: "United Kingdom" },
  },
  {
    label: "Tokyo vs. Hakone",
    urban: { id: 1850147, name: "Tokyo", latitude: 35.6762, longitude: 139.6503, country: "Japan" },
    rural: { id: 1863357, name: "Hakone", latitude: 35.2323, longitude: 139.107, country: "Japan" },
  },
];

export default function HeatIsland() {
  const [location, setLocation] = useLocation();
  const params = new URLSearchParams(location.split("?")[1] ?? "");
  const unitFromUrl = params.get("unit");
  const decadeFromUrl = params.get("decade");

  const [urbanCity, setUrbanCity] = useState<CitySearchResult | null>(DEFAULT_URBAN);
  const [ruralCity, setRuralCity] = useState<CitySearchResult | null>(DEFAULT_RURAL);
  const [decade, setDecade] = useState(decadeFromUrl || "2020s");
  const [isFahrenheit, setIsFahrenheit] = useState(unitFromUrl === "C" ? false : true);

  const updateUrl = useCallback((fahrenheit: boolean, dec: string) => {
    const p = new URLSearchParams();
    p.set("unit", fahrenheit ? "F" : "C");
    p.set("decade", dec);
    setLocation(`/heat-island?${p.toString()}`, { replace: true });
  }, [setLocation]);

  const handleUnitToggle = useCallback((val: boolean) => {
    setIsFahrenheit(val);
    updateUrl(val, decade);
  }, [decade, updateUrl]);

  const handleDecadeChange = useCallback((val: string) => {
    setDecade(val);
    updateUrl(isFahrenheit, val);
  }, [isFahrenheit, updateUrl]);

  const handleCopyLink = useCallback(() => {
    const url = new URL(window.location.href);
    const p = new URLSearchParams();
    p.set("unit", isFahrenheit ? "F" : "C");
    p.set("decade", decade);
    url.search = p.toString();
    navigator.clipboard.writeText(url.toString());
  }, [isFahrenheit, decade]);

  const fetchTemperature = async (city: CitySearchResult): Promise<LocationData> => {
    const params = new URLSearchParams({
      latitude: city.latitude.toString(),
      longitude: city.longitude.toString(),
      decade,
    });
    const response = await fetch(`/api/temperature?${params}`);
    if (!response.ok) throw new Error(`${response.status}: Failed to fetch data for ${city.name}`);
    const temperatures = await response.json();
    return { city, temperatures };
  };

  const { data: urbanData, isLoading: urbanLoading, error: urbanError, refetch: refetchUrban } = useQuery<LocationData>({
    queryKey: ["heat-island-urban", urbanCity?.id, decade],
    queryFn: () => fetchTemperature(urbanCity!),
    enabled: !!urbanCity,
    staleTime: 1000 * 60 * 5,
  });

  const { data: ruralData, isLoading: ruralLoading, error: ruralError, refetch: refetchRural } = useQuery<LocationData>({
    queryKey: ["heat-island-rural", ruralCity?.id, decade],
    queryFn: () => fetchTemperature(ruralCity!),
    enabled: !!ruralCity,
    staleTime: 1000 * 60 * 5,
  });

  const isLoading = urbanLoading || ruralLoading;
  const hasError = urbanError || ruralError;
  const hasBothCities = !!urbanData && !!ruralData;

  const urbanKoppen = urbanData ? classifyKoppen(urbanData.temperatures) : null;
  const ruralKoppen = ruralData ? classifyKoppen(ruralData.temperatures) : null;

  const comparisonData = useMemo(() => {
    if (!urbanData || !ruralData) return [];
    return monthNames.map((month, index) => {
      const urbanTemp = urbanData.temperatures[index];
      const ruralTemp = ruralData.temperatures[index];
      if (!urbanTemp || !ruralTemp) return { month, urban: 0, rural: 0, uhi: 0 };

      const urban = convertTemp(urbanTemp.average, isFahrenheit);
      const rural = convertTemp(ruralTemp.average, isFahrenheit);
      const uhi = Math.round((urban - rural) * 10) / 10;
      return { month, urban, rural, uhi };
    });
  }, [urbanData, ruralData, isFahrenheit]);

  const uhiStats = useMemo(() => {
    if (comparisonData.length === 0) return null;
    const uhiValues = comparisonData.map((d) => d.uhi);
    const avgUhi = Math.round((uhiValues.reduce((a, b) => a + b, 0) / uhiValues.length) * 10) / 10;
    const maxUhi = Math.max(...uhiValues);
    const maxMonth = monthNames[uhiValues.indexOf(maxUhi)];
    const minUhi = Math.min(...uhiValues);
    const minMonth = monthNames[uhiValues.indexOf(minUhi)];

    const summerUhi = Math.round(([5, 6, 7].reduce((a, i) => a + uhiValues[i], 0) / 3) * 10) / 10;
    const winterUhi = Math.round(([11, 0, 1].reduce((a, i) => a + uhiValues[i], 0) / 3) * 10) / 10;

    return { avgUhi, maxUhi, maxMonth, minUhi, minMonth, summerUhi, winterUhi };
  }, [comparisonData]);

  const handleSelectPair = useCallback((pair: CityPair) => {
    setUrbanCity(pair.urban);
    setRuralCity(pair.rural);
  }, []);

  const handleExportCsv = useCallback(() => {
    if (!urbanData || !ruralData || comparisonData.length === 0) return;
    const u = isFahrenheit ? "F" : "C";
    const header = `Month,${urbanData.city.name} (°${u}),${ruralData.city.name} (°${u}),UHI Intensity (°${u})`;
    const rows = comparisonData.map((d) => `${d.month},${d.urban},${d.rural},${d.uhi}`);
    const csv = [header, ...rows].join("\n");
    downloadCsv(`${urbanData.city.name}_vs_${ruralData.city.name}_UHI.csv`, csv);
  }, [urbanData, ruralData, comparisonData, isFahrenheit]);

  const unit = isFahrenheit ? "F" : "C";

  return (
    <div className="h-[calc(100vh-49px)] flex flex-col">
      <div className="p-4 pb-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">Urban Heat Island Explorer</h1>
            <p className="text-sm text-muted-foreground">
              Compare urban vs. rural temperatures to measure heat island effects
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
            <UnitToggle isFahrenheit={isFahrenheit} onToggle={handleUnitToggle} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-red-500" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Urban Location
              </span>
            </div>
            <CitySearch onSelectCity={setUrbanCity} placeholder="Search city..." />
            {urbanCity && (
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted-foreground truncate" data-testid="text-urban-city">
                  {urbanCity.name}{urbanCity.admin1 ? `, ${urbanCity.admin1}` : ""}, {urbanCity.country}
                </p>
                {urbanKoppen && (
                  <Badge variant="secondary" className="text-[10px] px-1 py-0 shrink-0" style={{ borderColor: urbanKoppen.color, color: urbanKoppen.color }}>
                    {urbanKoppen.code}
                  </Badge>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TreePine className="w-4 h-4 text-green-500" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Rural / Small Town
              </span>
            </div>
            <CitySearch onSelectCity={setRuralCity} placeholder="Search town..." />
            {ruralCity && (
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted-foreground truncate" data-testid="text-rural-city">
                  {ruralCity.name}{ruralCity.admin1 ? `, ${ruralCity.admin1}` : ""}, {ruralCity.country}
                </p>
                {ruralKoppen && (
                  <Badge variant="secondary" className="text-[10px] px-1 py-0 shrink-0" style={{ borderColor: ruralKoppen.color, color: ruralKoppen.color }}>
                    {ruralKoppen.code}
                  </Badge>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Decade
            </span>
            <Select value={decade} onValueChange={handleDecadeChange}>
              <SelectTrigger data-testid="select-decade">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {decades.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {hasError && (
        <div className="flex-1 flex items-center justify-center">
          <DataError
            error={(urbanError || ruralError) as Error}
            onRetry={() => { refetchUrban(); refetchRural(); }}
          />
        </div>
      )}

      {!hasError && (urbanCity || ruralCity) && (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            <div className="text-center space-y-2" data-testid="text-narrative-intro">
              <p className="text-sm text-muted-foreground">
                Singapore varies 4°F all year. Reykjavik varies 27°F. Tap any city to start exploring.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTED_PAIRS.map((pair) => (
                  <Button
                    key={pair.label}
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectPair(pair)}
                    data-testid={`button-pair-${pair.label.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {pair.label}
                  </Button>
                ))}
              </div>
            </div>
            {isLoading && (
              <div className="space-y-4">
                <Skeleton className="h-[350px] w-full" />
                <div className="grid grid-cols-3 gap-3">
                  <Skeleton className="h-[100px]" />
                  <Skeleton className="h-[100px]" />
                  <Skeleton className="h-[100px]" />
                </div>
              </div>
            )}

            {!isLoading && hasBothCities && uhiStats && (
              <>
                <div className="flex items-center justify-end">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Thermometer className="w-4 h-4 text-red-500" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Avg UHI Intensity
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-avg-uhi">
                      {uhiStats.avgUhi > 0 ? "+" : ""}{uhiStats.avgUhi}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">Annual average</p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Thermometer className="w-4 h-4 text-orange-500" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Peak UHI
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-peak-uhi">
                      {uhiStats.maxUhi > 0 ? "+" : ""}{uhiStats.maxUhi}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">in {uhiStats.maxMonth}</p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Building className="w-4 h-4 text-red-400" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Summer UHI
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-summer-uhi">
                      {uhiStats.summerUhi > 0 ? "+" : ""}{uhiStats.summerUhi}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">Jun / Jul / Aug</p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <TreePine className="w-4 h-4 text-blue-400" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Winter UHI
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-winter-uhi">
                      {uhiStats.winterUhi > 0 ? "+" : ""}{uhiStats.winterUhi}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">Dec / Jan / Feb</p>
                  </Card>
                </div>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold mb-3">
                    Temperature Comparison ({decade})
                  </h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={comparisonData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={{ stroke: "hsl(var(--border))" }} />
                        <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={{ stroke: "hsl(var(--border))" }} tickFormatter={(v) => `${v}°`} />
                        <Line type="monotone" dataKey="urban" name={urbanData.city.name} stroke="#ef4444" strokeWidth={3} dot={{ r: 4, fill: "#ef4444" }} />
                        <Line type="monotone" dataKey="rural" name={ruralData.city.name} stroke="#22c55e" strokeWidth={3} dot={{ r: 4, fill: "#22c55e" }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "8px" }}
                          formatter={(value: number, name: string) => [`${value}°${unit}`, name]}
                        />
                        <Legend formatter={(value) => <span style={{ color: "hsl(var(--foreground))", fontSize: "12px" }}>{value}</span>} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold mb-3">
                    UHI Intensity by Month (Urban - Rural)
                  </h3>
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={{ stroke: "hsl(var(--border))" }} />
                        <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={{ stroke: "hsl(var(--border))" }} tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}°`} />
                        <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                        <Bar
                          dataKey="uhi"
                          name="UHI Intensity"
                          fill="#f97316"
                          radius={[4, 4, 0, 0]}
                        />
                        <Tooltip
                          contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--popover-border))", borderRadius: "8px" }}
                          formatter={(value: number) => [`${value > 0 ? "+" : ""}${value}°${unit}`, "UHI Intensity"]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Info className="w-4 h-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold">Insights</h3>
                  </div>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    <div className="flex gap-2">
                      <Building className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <p>
                        <span className="font-medium text-foreground">{urbanData.city.name}</span> is on average{" "}
                        <span className="font-semibold text-foreground">
                          {Math.abs(uhiStats.avgUhi)}°{unit} {uhiStats.avgUhi >= 0 ? "warmer" : "cooler"}
                        </span>{" "}
                        than <span className="font-medium text-foreground">{ruralData.city.name}</span> across all months.
                      </p>
                    </div>
                    {uhiStats.summerUhi > uhiStats.winterUhi ? (
                      <div className="flex gap-2">
                        <Thermometer className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                        <p>
                          The heat island effect is stronger in summer ({uhiStats.summerUhi > 0 ? "+" : ""}{uhiStats.summerUhi}°{unit}) than winter ({uhiStats.winterUhi > 0 ? "+" : ""}{uhiStats.winterUhi}°{unit}). Summer UHI amplifies heat stress risks, increases energy demand for cooling, and can worsen air quality.
                        </p>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Thermometer className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <p>
                          The heat island effect is stronger in winter ({uhiStats.winterUhi > 0 ? "+" : ""}{uhiStats.winterUhi}°{unit}) than summer ({uhiStats.summerUhi > 0 ? "+" : ""}{uhiStats.summerUhi}°{unit}). Winter UHI is common in colder climates where buildings, heating systems, and reduced snow cover retain heat.
                        </p>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                      <p>
                        The peak difference occurs in <span className="font-medium text-foreground">{uhiStats.maxMonth}</span> at{" "}
                        <span className="font-semibold">{uhiStats.maxUhi > 0 ? "+" : ""}{uhiStats.maxUhi}°{unit}</span>.
                        The smallest difference is in <span className="font-medium text-foreground">{uhiStats.minMonth}</span> at{" "}
                        <span className="font-semibold">{uhiStats.minUhi > 0 ? "+" : ""}{uhiStats.minUhi}°{unit}</span>.
                      </p>
                    </div>
                  </div>
                </Card>
              </>
            )}

            {!isLoading && !hasBothCities && (urbanCity || ruralCity) && (
              <div className="flex items-center justify-center p-8">
                <p className="text-sm text-muted-foreground">
                  Select both an urban and rural location to compare their temperatures.
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
