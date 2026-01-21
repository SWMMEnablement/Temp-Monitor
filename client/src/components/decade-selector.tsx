import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { decades } from "@shared/schema";

interface DecadeSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  label?: string;
}

export function DecadeSelector({ value, onValueChange, label }: DecadeSelectorProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      )}
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger data-testid="select-decade" className="w-full">
          <SelectValue placeholder="Select decade" />
        </SelectTrigger>
        <SelectContent>
          {decades.map((decade) => (
            <SelectItem key={decade} value={decade}>
              {decade}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
