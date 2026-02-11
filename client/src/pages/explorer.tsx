import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { ControlPanel } from "@/components/control-panel";
import { VisualizationContainer } from "@/components/visualization-container";
import {
  CitySearchResult,
  SelectedCity,
  CityTemperatureData,
  cityColors,
} from "@shared/schema";

export default function Explorer() {
  const [isFahrenheit, setIsFahrenheit] = useState(true);
  const [temperatureType, setTemperatureType] = useState("average");
  const [selectedCities, setSelectedCities] = useState<(SelectedCity | null)[]>([
    null,
    null,
    null,
  ]);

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

  const activeCities = selectedCities.filter(
    (city): city is SelectedCity => city !== null
  );

  const { data: temperatureData = [], isLoading } = useQuery<CityTemperatureData[]>({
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
            throw new Error(`Failed to fetch temperature for ${selectedCity.city.name}`);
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
        <VisualizationContainer
          data={temperatureData}
          temperatureType={temperatureType}
          isFahrenheit={isFahrenheit}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
