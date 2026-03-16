import { z } from "zod";

export const monthNames = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
] as const;

export const decades = ["1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"] as const;

export const temperatureTypes = ["average", "high", "low", "feelsLike"] as const;

export const cityColors = [
  "#f97316", // orange
  "#22c55e", // green
  "#a855f7", // purple
  "#3b82f6", // blue
  "#ef4444", // red
] as const;

export const citySearchResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  country: z.string(),
  admin1: z.string().optional(),
});

export type CitySearchResult = z.infer<typeof citySearchResultSchema>;

export const monthlyTemperatureSchema = z.object({
  month: z.string(),
  average: z.number(),
  high: z.number(),
  low: z.number(),
  feelsLike: z.number(),
  precipitation: z.number().optional(),
  sunshine: z.number().optional(),
  windSpeed: z.number().optional(),
});

export type MonthlyTemperature = z.infer<typeof monthlyTemperatureSchema>;

export const cityTemperatureDataSchema = z.object({
  city: citySearchResultSchema,
  decade: z.string(),
  temperatures: z.array(monthlyTemperatureSchema),
  color: z.string(),
});

export type CityTemperatureData = z.infer<typeof cityTemperatureDataSchema>;

export const temperatureRequestSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  decade: z.string(),
});

export type TemperatureRequest = z.infer<typeof temperatureRequestSchema>;

export interface SelectedCity {
  city: CitySearchResult;
  decade: string;
  color: string;
}
