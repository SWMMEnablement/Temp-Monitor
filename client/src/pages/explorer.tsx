import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { ControlPanel } from "@/components/control-panel";
import { VisualizationContainer } from "@/components/visualization-container";
import { DataError } from "@/components/data-error";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CitySearchResult,
  SelectedCity,
  CityTemperatureData,
  cityColors,
} from "@shared/schema";
import { Link2 } from "lucide-react";
import { useLocation } from "wouter";

const NYC: CitySearchResult = {
  id: 5128581, name: "New York", latitude: 40.7143, longitude: -74.006, country: "United States", admin1: "New York",
};
const LONDON: CitySearchResult = {
  id: 2643743, name: "London", latitude: 51.5074, longitude: -0.1278, country: "United Kingdom",
};
const PHOENIX: CitySearchResult = {
  id: 5308655, name: "Phoenix", latitude: 33.4484, longitude: -112.074, country: "United States", admin1: "Arizona",
};
const SINGAPORE: CitySearchResult = {
  id: 1880252, name: "Singapore", latitude: 1.2897, longitude: 103.8501, country: "Singapore",
};
const REYKJAVIK: CitySearchResult = {
  id: 3413829, name: "Reykjavik", latitude: 64.1355, longitude: -21.8954, country: "Iceland",
};

interface PresetComparison {
  label: string;
  cities: SelectedCity[];
}

const PRESET_COMPARISONS: PresetComparison[] = [
  {
    label: "New York: 1960s vs 2020s",
    cities: [
      { city: NYC, decade: "1960s", color: cityColors[0] },
      { city: NYC, decade: "2020s", color: cityColors[1] },
    ],
  },
  {
    label: "London vs Phoenix vs Singapore",
    cities: [
      { city: LONDON, decade: "2020s", color: cityColors[0] },
      { city: PHOENIX, decade: "2020s", color: cityColors[1] },
      { city: SINGAPORE, decade: "2020s", color: cityColors[2] },
    ],
  },
  {
    label: "Arctic vs Tropical (2020s)",
    cities: [
      { city: REYKJAVIK, decade: "2020s", color: cityColors[0] },
      { city: SINGAPORE, decade: "2020s", color: cityColors[1] },
    ],
  },
];

const DEFAULT_CITIES: (SelectedCity | null)[] = [
  { city: NYC, decade: "1960s", color: cityColors[0] },
  { city: NYC, decade: "2020s", color: cityColors[1] },
  null,
];

export default function Explorer() {
  const [location, setLocation] = useLocation();
  const urlParams = new URLSearchParams(location.split("?")[1] ?? "");
  const presetFromUrl = urlParams.get("preset");

  const initialCities = presetFromUrl
    ? PRESET_COMPARISONS.find((p) => p.label === presetFromUrl)?.cities
    : undefined;

  const [isFahrenheit, setIsFahrenheit] = useState(true);
  const [temperatureType, setTemperatureType] = useState("average");
  const [selectedCities, setSelectedCities] = useState<(SelectedCity | null)[]>(
    initialCities
      ? [...initialCities, ...Array(3 - initialCities.length).fill(null)].slice(0, 3)
      : DEFAULT_CITIES
  );

  const handleSelectCity = useCallback(
    (slotIndex: number, city: CitySearchResult) => {
      setSelectedCities((prev) => {
        const updated = [...prev];
        updated[slotIndex] = {
          city,
          decade: prev[slotIndex]?.decade || "2020s",
          color: cityColors[slotIndex],
        };
        return updated;
      });
    },
    []
  );

  const handleRemoveCity = useCallback((slotIndex: number) => {
    setSelectedCities((prev) => {
      const updated = [...prev];
      updated[slotIndex] = null;
      return updated;
    });
  }, []);

  const handleDecadeChange = useCallback((slotIndex: number, decade: string) => {
    setSelectedCities((prev) => {
      const updated = [...prev];
      if (updated[slotIndex]) {
        updated[slotIndex] = {
          ...updated[slotIndex]!,
          decade,
        };
      }
      return updated;
    });
  }, []);

  const handlePresetChange = useCallback((presetLabel: string) => {
    const preset = PRESET_COMPARISONS.find((p) => p.label === presetLabel);
    if (!preset) return;
    const cities: (SelectedCity | null)[] = [
      ...preset.cities.map((c, i) => ({ ...c, color: cityColors[i] })),
      ...Array(3 - preset.cities.length).fill(null),
    ].slice(0, 3);
    setSelectedCities(cities);
    const p = new URLSearchParams();
    p.set("preset", presetLabel);
    setLocation(`/explorer?${p.toString()}`, { replace: true });
  }, [setLocation]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
  }, []);

  const activeCities = selectedCities.filter(
    (city): city is SelectedCity => city !== null
  );

  const { data: temperatureData = [], isLoading, error, refetch } = useQuery<CityTemperatureData[]>({
    queryKey: ["temperatureData", ...activeCities.map((c) => `${c.city.id}-${c.decade}`)],
    queryFn: async () => {
      if (activeCities.length === 0) return [];

      const results = await Promise.all(
        activeCities.map(async (selectedCity) => {
          const params = new URLSearchParams({
            latitude: selectedCity.city.latitude.toString(),
            longitude: selectedCity.city.longitude.toString(),
            decade: selectedCity.decade,
          });

          const response = await fetch(`/api/temperature?${params}`);
          if (!response.ok) {
            throw new Error(`${response.status}: Failed to fetch temperature for ${selectedCity.city.name}`);
          }

          const temperatures = await response.json();
          return {
            city: selectedCity.city,
            decade: selectedCity.decade,
            temperatures,
            color: selectedCity.color,
          } as CityTemperatureData;
        })
      );

      return results;
    },
    enabled: activeCities.length > 0,
    staleTime: 1000 * 60 * 5,
  });

  return (
    <div className="flex h-[calc(100vh-49px)]">
      <aside className="w-[280px] shrink-0 hidden md:block border-r border-border">
        <div className="p-3 border-b border-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Presets
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyLink}
              data-testid="button-copy-link"
              title="Copy shareable link"
              className="h-7 px-2"
            >
              <Link2 className="w-3.5 h-3.5" />
            </Button>
          </div>
          <Select onValueChange={handlePresetChange}>
            <SelectTrigger data-testid="select-preset" className="w-full">
              <SelectValue placeholder="Load a preset..." />
            </SelectTrigger>
            <SelectContent>
              {PRESET_COMPARISONS.map((preset) => (
                <SelectItem key={preset.label} value={preset.label}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ControlPanel
          isFahrenheit={isFahrenheit}
          onUnitToggle={setIsFahrenheit}
          temperatureType={temperatureType}
          onTemperatureTypeChange={setTemperatureType}
          selectedCities={selectedCities}
          onSelectCity={handleSelectCity}
          onRemoveCity={handleRemoveCity}
          onDecadeChange={handleDecadeChange}
        />
      </aside>

      <div className="flex-1 p-4 min-h-0">
        {error ? (
          <DataError error={error as Error} onRetry={() => refetch()} />
        ) : (
          <VisualizationContainer
            data={temperatureData}
            temperatureType={temperatureType}
            isFahrenheit={isFahrenheit}
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}
