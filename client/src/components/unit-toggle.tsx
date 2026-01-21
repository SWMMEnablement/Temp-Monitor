import { Switch } from "@/components/ui/switch";

interface UnitToggleProps {
  isFahrenheit: boolean;
  onToggle: (value: boolean) => void;
}

export function UnitToggle({ isFahrenheit, onToggle }: UnitToggleProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {isFahrenheit ? "°F" : "°C"}
      </span>
      <Switch
        data-testid="switch-unit"
        checked={isFahrenheit}
        onCheckedChange={onToggle}
        className="data-[state=checked]:bg-primary"
      />
    </div>
  );
}
