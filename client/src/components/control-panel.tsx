import { ThemeToggle } from "./theme-toggle";
import { UnitToggle } from "./unit-toggle";
import { TemperatureTypeSelector } from "./temperature-type-selector";
import { CitySlot } from "./city-slot";
import { CitySearchResult, SelectedCity, cityColors } from "@shared/schema";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface ControlPanelProps {
  isFahrenheit: boolean;
  onUnitToggle: (value: boolean) => void;
  temperatureType: string;
  onTemperatureTypeChange: (type: string) => void;
  selectedCities: (SelectedCity | null)[];
  onSelectCity: (slotIndex: number, city: CitySearchResult) => void;
  onRemoveCity: (slotIndex: number) => void;
  onDecadeChange: (slotIndex: number, decade: string) => void;
}

export function ControlPanel({
  isFahrenheit,
  onUnitToggle,
  temperatureType,
  onTemperatureTypeChange,
  selectedCities,
  onSelectCity,
  onRemoveCity,
  onDecadeChange,
}: ControlPanelProps) {
  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      <div className="flex items-center justify-between gap-4 p-4 border-b border-sidebar-border flex-wrap">
        <ThemeToggle />
        <UnitToggle isFahrenheit={isFahrenheit} onToggle={onUnitToggle} />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          <TemperatureTypeSelector
            selected={temperatureType}
            onSelect={onTemperatureTypeChange}
          />

          <Separator />

          {[0, 1, 2].map((slotIndex) => (
            <div key={slotIndex}>
              <CitySlot
                slotNumber={slotIndex + 1}
                selectedCity={selectedCities[slotIndex]}
                onSelectCity={(city) => onSelectCity(slotIndex, city)}
                onRemoveCity={() => onRemoveCity(slotIndex)}
                onDecadeChange={(decade) => onDecadeChange(slotIndex, decade)}
                color={cityColors[slotIndex]}
              />
              {slotIndex < 2 && <Separator className="mt-6" />}
            </div>
          ))}

          <div className="pt-4 text-xs text-muted-foreground text-center">
            <p>Drag the radial chart to rotate</p>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
