import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

const temperatureTypeLabels = {
  average: "Average",
  feelsLike: "Feels Like",
  high: "High",
  mean: "Mean",
  low: "Low",
} as const;

const temperatureTypeDescriptions = {
  average: "The average daily temperature for each month, calculated from daily mean temperatures.",
  feelsLike: "Apparent temperature that accounts for humidity and wind conditions, representing how the temperature actually feels to the human body.",
  high: "The average of daily maximum temperatures for each month.",
  mean: "The arithmetic mean of all recorded temperatures.",
  low: "The average of daily minimum temperatures for each month.",
} as const;

interface TemperatureTypeSelectorProps {
  selected: string;
  onSelect: (type: string) => void;
}

export function TemperatureTypeSelector({ selected, onSelect }: TemperatureTypeSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Temperature Type
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
          </TooltipTrigger>
          <TooltipContent side="right" className="max-w-[250px]">
            <p className="text-sm">
              Select the type of temperature data to display. Hover over each option for more details.
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
      
      <div className="flex flex-wrap gap-1">
        <div className="flex gap-1">
          {(["average", "feelsLike"] as const).map((type) => (
            <Tooltip key={type}>
              <TooltipTrigger asChild>
                <Button
                  data-testid={`button-temp-type-${type}`}
                  size="sm"
                  variant={selected === type ? "default" : "secondary"}
                  onClick={() => onSelect(type)}
                  className="text-xs"
                >
                  {temperatureTypeLabels[type]}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[220px]">
                <p className="text-sm">{temperatureTypeDescriptions[type]}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <div className="flex gap-1">
          {(["high", "low"] as const).map((type) => (
            <Tooltip key={type}>
              <TooltipTrigger asChild>
                <Button
                  data-testid={`button-temp-type-${type}`}
                  size="sm"
                  variant={selected === type ? "default" : "secondary"}
                  onClick={() => onSelect(type)}
                  className="text-xs"
                >
                  {temperatureTypeLabels[type]}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[220px]">
                <p className="text-sm">{temperatureTypeDescriptions[type]}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </div>
  );
}
