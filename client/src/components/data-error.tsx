import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DataErrorProps {
  error: Error;
  onRetry: () => void;
  cityName?: string;
}

export function DataError({ error, onRetry, cityName }: DataErrorProps) {
  const msg = error.message.toLowerCase();
  const isRateLimit = msg.includes("429") || msg.includes("rate limit") || msg.includes("limit exceeded");

  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center" data-testid="data-error">
      <AlertCircle className="w-8 h-8 text-amber-500" />
      <h3 className="font-semibold text-sm">
        {isRateLimit
          ? "Too many requests — please wait a moment"
          : `Could not load data${cityName ? ` for ${cityName}` : ""}`}
      </h3>
      <p className="text-xs text-muted-foreground max-w-xs">
        {isRateLimit
          ? "The climate data API has a rate limit. Try again in a few minutes."
          : "The Open-Meteo API may be temporarily unavailable."}
      </p>
      <Button
        onClick={onRetry}
        size="sm"
        data-testid="button-retry"
      >
        Try Again
      </Button>
    </div>
  );
}
