import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { CitySearch } from "@/components/city-search";
import { UnitToggle } from "@/components/unit-toggle";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart,
} from "recharts";
import { CitySearchResult, MonthlyTemperature, monthNames } from "@shared/schema";
import { TrendingUp, TrendingDown, Minus, Flame, Snowflake, ArrowRight } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const decadeList = ["1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"];
const decadeColors = [
  "#94a3b8",
  "#a78bfa",
  "#60a5fa",
  "#34d399",
  "#fbbf24",
  "#f97316",
  "#ef4444",
];

function convertTemp(celsius: number, toFahrenheit: boolean): number {
  if (toFahrenheit) return Math.round((celsius * 9) / 5 + 32);
  return Math.round(celsius * 10) / 10;
}

interface DecadeData {
  decade: string;
  temperatures: MonthlyTemperature[];
  color: string;
}

export default function ClimateShift() {
  const [selectedCity, setSelectedCity] = useState<CitySearchResult | null>(null);
  const [isFahrenheit, setIsFahrenheit] = useState(true);

  const { data: decadeData = [], isLoading } = useQuery<DecadeData[]>({
    queryKey: ["climate-shift", selectedCity?.id],
    queryFn: async () => {
      if (!selectedCity) return [];

      const results = await Promise.all(
        decadeList.map(async (decade, index) => {
          const params = new URLSearchParams({
            latitude: selectedCity.latitude.toString(),
            longitude: selectedCity.longitude.toString(),
            decade,
          });

          const response = await fetch(`/api/temperature?${params}`);
          if (!response.ok) throw new Error(`Failed to fetch ${decade} data`);
          const temperatures = await response.json();
          return { decade, temperatures, color: decadeColors[index] };
        })
      );

      return results;
    },
    enabled: !!selectedCity,
    staleTime: 1000 * 60 * 10,
  });

  const chartData = useMemo(() => {
    if (decadeData.length === 0) return [];
    return monthNames.map((month, index) => {
      const point: Record<string, string | number> = { month };
      decadeData.forEach((dd) => {
        const temp = dd.temperatures[index];
        if (temp) {
          point[dd.decade] = convertTemp(temp.average, isFahrenheit);
        }
      });
      return point;
    });
  }, [decadeData, isFahrenheit]);

  const warmingTrend = useMemo(() => {
    if (decadeData.length < 2) return [];
    const first = decadeData[0];
    const last = decadeData[decadeData.length - 1];
    if (!first || !last) return [];

    return monthNames.map((month, index) => {
      const firstTemp = first.temperatures[index];
      const lastTemp = last.temperatures[index];
      if (!firstTemp || !lastTemp) return { month, delta: 0, firstAvg: 0, lastAvg: 0 };
      const firstAvg = convertTemp(firstTemp.average, isFahrenheit);
      const lastAvg = convertTemp(lastTemp.average, isFahrenheit);
      return {
        month,
        delta: Math.round((lastAvg - firstAvg) * 10) / 10,
        firstAvg,
        lastAvg,
      };
    });
  }, [decadeData, isFahrenheit]);

  const overallStats = useMemo(() => {
    if (warmingTrend.length === 0) return null;
    const deltas = warmingTrend.map((t) => t.delta);
    const avgWarming = Math.round((deltas.reduce((a, b) => a + b, 0) / deltas.length) * 10) / 10;
    const maxWarming = Math.max(...deltas);
    const maxWarmingMonth = monthNames[deltas.indexOf(maxWarming)];
    const minWarming = Math.min(...deltas);
    const minWarmingMonth = monthNames[deltas.indexOf(minWarming)];

    const firstDecade = decadeData[0]?.decade || "";
    const lastDecade = decadeData[decadeData.length - 1]?.decade || "";

    const summerMonths = [5, 6, 7];
    const winterMonths = [11, 0, 1];
    const summerWarming = Math.round(
      (summerMonths.reduce((a, i) => a + deltas[i], 0) / summerMonths.length) * 10
    ) / 10;
    const winterWarming = Math.round(
      (winterMonths.reduce((a, i) => a + deltas[i], 0) / winterMonths.length) * 10
    ) / 10;

    return {
      avgWarming,
      maxWarming,
      maxWarmingMonth,
      minWarming,
      minWarmingMonth,
      firstDecade,
      lastDecade,
      summerWarming,
      winterWarming,
    };
  }, [warmingTrend, decadeData]);

  const unit = isFahrenheit ? "F" : "C";

  return (
    <div className="h-[calc(100vh-49px)] flex flex-col">
      <div className="p-4 pb-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold" data-testid="text-page-title">Climate Shift</h1>
            <p className="text-sm text-muted-foreground">
              Visualizing a city's warming across decades
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <UnitToggle isFahrenheit={isFahrenheit} onToggle={setIsFahrenheit} />
            <div className="w-[260px]">
              <CitySearch
                onSelectCity={setSelectedCity}
                placeholder="Search for a city..."
              />
            </div>
          </div>
        </div>
      </div>

      {!selectedCity && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md space-y-3">
            <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto" />
            <h2 className="text-lg font-semibold">How has your city's climate changed?</h2>
            <p className="text-sm text-muted-foreground">
              Search for any city to see how its average temperatures have shifted from the 1960s to the 2020s. Discover warming trends, seasonal shifts, and what they mean.
            </p>
          </div>
        </div>
      )}

      {selectedCity && (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold" data-testid="text-selected-city">
                {selectedCity.name}
              </h2>
              <span className="text-sm text-muted-foreground">
                {selectedCity.admin1 ? `${selectedCity.admin1}, ` : ""}{selectedCity.country}
              </span>
            </div>

            {isLoading && (
              <div className="space-y-4">
                <Skeleton className="h-[350px] w-full" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Skeleton className="h-[100px]" />
                  <Skeleton className="h-[100px]" />
                  <Skeleton className="h-[100px]" />
                </div>
              </div>
            )}

            {!isLoading && decadeData.length > 0 && overallStats && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      {overallStats.avgWarming > 0 ? (
                        <TrendingUp className="w-4 h-4 text-red-500" />
                      ) : overallStats.avgWarming < 0 ? (
                        <TrendingDown className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Minus className="w-4 h-4 text-muted-foreground" />
                      )}
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Average Change
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-avg-warming">
                      {overallStats.avgWarming > 0 ? "+" : ""}{overallStats.avgWarming}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {overallStats.firstDecade} to {overallStats.lastDecade}
                    </p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Flame className="w-4 h-4 text-orange-500" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Most Warming
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-max-warming">
                      +{overallStats.maxWarming}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      in {overallStats.maxWarmingMonth}
                    </p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Flame className="w-4 h-4 text-red-400" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Summer Change
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-summer-warming">
                      {overallStats.summerWarming > 0 ? "+" : ""}{overallStats.summerWarming}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">Jun / Jul / Aug average</p>
                  </Card>

                  <Card className="p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Snowflake className="w-4 h-4 text-blue-400" />
                      <span className="text-xs text-muted-foreground uppercase tracking-wide">
                        Winter Change
                      </span>
                    </div>
                    <p className="text-2xl font-bold" data-testid="text-winter-warming">
                      {overallStats.winterWarming > 0 ? "+" : ""}{overallStats.winterWarming}°{unit}
                    </p>
                    <p className="text-xs text-muted-foreground">Dec / Jan / Feb average</p>
                  </Card>
                </div>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold mb-3">Monthly Temperatures Across Decades</h3>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis
                          dataKey="month"
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                        />
                        <YAxis
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                          tickFormatter={(v) => `${v}°`}
                          label={{ value: `°${unit}`, angle: -90, position: "insideLeft", fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                        />
                        {decadeData.map((dd) => (
                          <Line
                            key={dd.decade}
                            type="monotone"
                            dataKey={dd.decade}
                            stroke={dd.color}
                            strokeWidth={dd.decade === "2020s" ? 3 : 1.5}
                            strokeOpacity={dd.decade === "2020s" || dd.decade === "1960s" ? 1 : 0.6}
                            dot={dd.decade === "2020s" || dd.decade === "1960s" ? { r: 3, fill: dd.color } : false}
                            activeDot={{ r: 5, fill: dd.color, strokeWidth: 2, stroke: "hsl(var(--background))" }}
                          />
                        ))}
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--popover))",
                            border: "1px solid hsl(var(--popover-border))",
                            borderRadius: "8px",
                            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                          }}
                          labelStyle={{ color: "hsl(var(--popover-foreground))", fontWeight: 600 }}
                          formatter={(value: number, name: string) => [`${value}°${unit}`, name]}
                        />
                        <Legend
                          formatter={(value) => (
                            <span style={{ color: "hsl(var(--foreground))", fontSize: "11px" }}>{value}</span>
                          )}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold mb-3">
                    Warming by Month ({overallStats.firstDecade} <ArrowRight className="w-3 h-3 inline" /> {overallStats.lastDecade})
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={warmingTrend} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />
                        <XAxis
                          dataKey="month"
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                        />
                        <YAxis
                          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                          axisLine={{ stroke: "hsl(var(--border))" }}
                          tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}°`}
                        />
                        <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" />
                        <Area
                          type="monotone"
                          dataKey="delta"
                          stroke="#ef4444"
                          fill="#ef4444"
                          fillOpacity={0.15}
                          strokeWidth={2}
                          dot={{ r: 4, fill: "#ef4444" }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--popover))",
                            border: "1px solid hsl(var(--popover-border))",
                            borderRadius: "8px",
                          }}
                          formatter={(value: number) => [
                            `${value > 0 ? "+" : ""}${value}°${unit}`,
                            "Change",
                          ]}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="text-sm font-semibold mb-3">What does this mean?</h3>
                  <div className="space-y-3 text-sm text-muted-foreground">
                    {overallStats.avgWarming > 0 && (
                      <div className="flex gap-2">
                        <TrendingUp className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <p>
                          <span className="font-medium text-foreground">{selectedCity.name}</span> has warmed by an average of{" "}
                          <span className="font-semibold text-red-500">
                            {overallStats.avgWarming}°{unit}
                          </span>{" "}
                          from the {overallStats.firstDecade} to the {overallStats.lastDecade}. This is consistent with global warming trends observed worldwide.
                        </p>
                      </div>
                    )}
                    {overallStats.winterWarming > overallStats.summerWarming && (
                      <div className="flex gap-2">
                        <Snowflake className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <p>
                          Winters have warmed more ({overallStats.winterWarming > 0 ? "+" : ""}{overallStats.winterWarming}°{unit}) than summers ({overallStats.summerWarming > 0 ? "+" : ""}{overallStats.summerWarming}°{unit}). This pattern of accelerated winter warming is a well-documented characteristic of climate change, especially at higher latitudes.
                        </p>
                      </div>
                    )}
                    {overallStats.summerWarming >= overallStats.winterWarming && overallStats.summerWarming > 0 && (
                      <div className="flex gap-2">
                        <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                        <p>
                          Summers have warmed significantly ({overallStats.summerWarming > 0 ? "+" : ""}{overallStats.summerWarming}°{unit}), which can increase heat-related health risks, energy demand for cooling, and stress on water resources.
                        </p>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                      <p>
                        The month with the largest temperature shift is <span className="font-medium text-foreground">{overallStats.maxWarmingMonth}</span>, which has changed by{" "}
                        <span className="font-semibold">{overallStats.maxWarming > 0 ? "+" : ""}{overallStats.maxWarming}°{unit}</span>.
                      </p>
                    </div>
                  </div>
                </Card>
              </>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
