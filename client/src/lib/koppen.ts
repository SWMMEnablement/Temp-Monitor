import { MonthlyTemperature } from "@shared/schema";

interface KoppenResult {
  code: string;
  label: string;
  description: string;
  color: string;
}

export function classifyKoppen(temps: MonthlyTemperature[]): KoppenResult {
  if (!temps || temps.length < 12) {
    return { code: "?", label: "Unknown", description: "Insufficient data", color: "#6b7280" };
  }

  const avgTemps = temps.map((m) => m.average);
  const coldest = Math.min(...avgTemps);
  const hottest = Math.max(...avgTemps);
  const warmMonths = avgTemps.filter((t) => t >= 10).length;
  const annualAvg = avgTemps.reduce((a, b) => a + b, 0) / 12;

  if (coldest >= 18) {
    return { code: "Af", label: "Tropical", description: "Warm year-round, no cold season", color: "#ef4444" };
  }

  if (hottest < 10) {
    if (hottest < 0) {
      return { code: "EF", label: "Ice Cap", description: "Perpetual frost", color: "#93c5fd" };
    }
    return { code: "ET", label: "Tundra", description: "Very cold, brief cool summers", color: "#bfdbfe" };
  }

  if (coldest >= -3 && hottest >= 10) {
    if (coldest >= 0) {
      if (hottest >= 22) {
        return { code: "Cfa", label: "Humid Subtropical", description: "Hot summers, mild winters", color: "#84cc16" };
      }
      return { code: "Cfb", label: "Oceanic", description: "Mild year-round, cool summers", color: "#22c55e" };
    }
    if (hottest >= 22) {
      return { code: "Csa", label: "Mediterranean", description: "Hot dry summers, mild wet winters", color: "#eab308" };
    }
    return { code: "Csb", label: "Warm Mediterranean", description: "Warm dry summers, mild winters", color: "#f59e0b" };
  }

  if (coldest < -3 && hottest >= 10) {
    if (hottest >= 22) {
      if (coldest < -38) {
        return { code: "Dfd", label: "Subarctic Continental", description: "Extreme winters, warm summers", color: "#a78bfa" };
      }
      return { code: "Dfa", label: "Hot Continental", description: "Hot summers, cold winters", color: "#8b5cf6" };
    }
    if (warmMonths >= 4) {
      return { code: "Dfb", label: "Warm Continental", description: "Warm summers, cold winters", color: "#7c3aed" };
    }
    return { code: "Dfc", label: "Subarctic", description: "Cool summers, very cold winters", color: "#6d28d9" };
  }

  if (annualAvg < 0) {
    return { code: "ET", label: "Tundra", description: "Very cold climate", color: "#bfdbfe" };
  }

  return { code: "Cf", label: "Temperate", description: "Moderate climate", color: "#22c55e" };
}
