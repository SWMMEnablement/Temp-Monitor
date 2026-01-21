import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CitySearch } from "./city-search";
import { DecadeSelector } from "./decade-selector";
import { CitySearchResult, SelectedCity } from "@shared/schema";

interface CitySlotProps {
  slotNumber: number;
  selectedCity: SelectedCity | null;
  onSelectCity: (city: CitySearchResult) => void;
  onRemoveCity: () => void;
  onDecadeChange: (decade: string) => void;
  color: string;
}

export function CitySlot({
  slotNumber,
  selectedCity,
  onSelectCity,
  onRemoveCity,
  onDecadeChange,
  color,
}: CitySlotProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          City {slotNumber}
        </span>
      </div>

      <CitySearch
        onSelectCity={onSelectCity}
        placeholder="Search for a city..."
      />

      <DecadeSelector
        value={selectedCity?.decade || "2020s"}
        onValueChange={onDecadeChange}
        label="Decade"
      />

      {selectedCity && (
        <div className="flex items-center justify-between p-2 bg-card border border-card-border rounded-md">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: color }}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {selectedCity.city.name} ({selectedCity.decade})
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {selectedCity.city.admin1 ? `${selectedCity.city.admin1}, ` : ""}
                {selectedCity.city.country}
              </p>
            </div>
          </div>
          <Button
            data-testid={`button-remove-city-${slotNumber}`}
            size="icon"
            variant="ghost"
            onClick={onRemoveCity}
            className="shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
