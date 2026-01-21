import { useState, useCallback, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ControlPanel } from "@/components/control-panel";
import { VisualizationContainer } from "@/components/visualization-container";
import {
  CitySearchResult,
  SelectedCity,
  CityTemperatureData,
  cityColors,
} from "@shared/schema";

export default function Home() {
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

  const temperatureQueries = activeCities.map((selectedCity) => {
    const queryKey = [
      "/api/temperature",
      selectedCity.city.latitude,
      selectedCity.city.longitude,
      selectedCity.decade,
    ];

    return {
      selectedCity,
      queryKey,
    };
  });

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
    <div className="flex flex-col h-screen bg-background">
      <header className="flex flex-col items-center justify-center py-4 px-4 border-b border-border">
        <h1 className="text-2xl md:text-3xl font-bold text-primary tracking-tight">
          City Temperature Explorer
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Compare monthly temperature patterns across cities and decades
        </p>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-[280px] md:w-[320px] shrink-0 hidden md:block">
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

        <main className="flex-1 p-4 min-h-0">
          <VisualizationContainer
            data={temperatureData}
            temperatureType={temperatureType}
            isFahrenheit={isFahrenheit}
            isLoading={isLoading}
          />
        </main>
      </div>

      <div className="md:hidden">
        <MobileControls
          isFahrenheit={isFahrenheit}
          onUnitToggle={setIsFahrenheit}
          temperatureType={temperatureType}
          onTemperatureTypeChange={setTemperatureType}
          selectedCities={selectedCities}
          onSelectCity={handleSelectCity}
          onRemoveCity={handleRemoveCity}
          onDecadeChange={handleDecadeChange}
        />
      </div>
    </div>
  );
}

function MobileControls({
  isFahrenheit,
  onUnitToggle,
  temperatureType,
  onTemperatureTypeChange,
  selectedCities,
  onSelectCity,
  onRemoveCity,
  onDecadeChange,
}: {
  isFahrenheit: boolean;
  onUnitToggle: (value: boolean) => void;
  temperatureType: string;
  onTemperatureTypeChange: (type: string) => void;
  selectedCities: (SelectedCity | null)[];
  onSelectCity: (slotIndex: number, city: CitySearchResult) => void;
  onRemoveCity: (slotIndex: number) => void;
  onDecadeChange: (slotIndex: number, decade: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 bg-primary text-primary-foreground rounded-full p-4 shadow-lg"
        data-testid="button-mobile-controls"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="4" x2="20" y1="12" y2="12" />
          <line x1="4" x2="20" y1="6" y2="6" />
          <line x1="4" x2="20" y1="18" y2="18" />
        </svg>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <div className="fixed inset-x-0 bottom-0 h-[80vh] bg-sidebar border-t border-sidebar-border rounded-t-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
              <span className="font-semibold">Settings</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-close-mobile-controls"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>
            <div className="h-[calc(100%-60px)] overflow-auto">
              <ControlPanel
                isFahrenheit={isFahrenheit}
                onUnitToggle={onUnitToggle}
                temperatureType={temperatureType}
                onTemperatureTypeChange={onTemperatureTypeChange}
                selectedCities={selectedCities}
                onSelectCity={onSelectCity}
                onRemoveCity={onRemoveCity}
                onDecadeChange={onDecadeChange}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
