import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";

const citySearchSchema = z.object({
  q: z.string().min(2),
});

const temperatureRequestSchema = z.object({
  latitude: z.string().transform((v) => parseFloat(v)),
  longitude: z.string().transform((v) => parseFloat(v)),
  decade: z.string(),
});

interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
    admin1?: string;
  }>;
}

interface OpenMeteoClimateResponse {
  daily?: {
    time: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    temperature_2m_mean?: number[];
    apparent_temperature_max?: number[];
    apparent_temperature_min?: number[];
    apparent_temperature_mean?: number[];
    precipitation_sum?: number[];
    sunshine_duration?: number[];
    wind_speed_10m_max?: number[];
  };
}

function getDecadeDateRange(decade: string): { startDate: string; endDate: string } {
  const decadeStart = parseInt(decade.replace("s", ""));
  const decadeEnd = decadeStart + 9;
  
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = String(today.getMonth() + 1).padStart(2, "0");
  const currentDay = String(today.getDate()).padStart(2, "0");
  const todayStr = `${currentYear}-${currentMonth}-${currentDay}`;
  
  const startDate = `${decadeStart}-01-01`;
  let endDate = `${decadeEnd}-12-31`;
  
  if (decadeEnd > currentYear || (decadeEnd === currentYear && endDate > todayStr)) {
    endDate = todayStr;
  }
  
  if (decadeStart > currentYear) {
    return { startDate: todayStr, endDate: todayStr };
  }
  
  return { startDate, endDate };
}

function calculateMonthlyAverages(
  times: string[],
  maxTemps: number[],
  minTemps: number[],
  meanTemps: number[],
  feelsLikeMax: number[],
  feelsLikeMin: number[],
  feelsLikeMean: number[],
  precipitationSums: number[],
  sunshineDurations: number[],
  windSpeedMaxes: number[]
) {
  const monthlyData: {
    [month: number]: {
      high: number[];
      low: number[];
      average: number[];
      feelsLike: number[];
      precipitation: number[];
      sunshine: number[];
      windSpeed: number[];
    };
  } = {};

  for (let i = 0; i < 12; i++) {
    monthlyData[i] = { high: [], low: [], average: [], feelsLike: [], precipitation: [], sunshine: [], windSpeed: [] };
  }

  times.forEach((time, index) => {
    const date = new Date(time);
    const month = date.getMonth();

    if (maxTemps[index] !== undefined) {
      monthlyData[month].high.push(maxTemps[index]);
    }
    if (minTemps[index] !== undefined) {
      monthlyData[month].low.push(minTemps[index]);
    }
    if (meanTemps[index] !== undefined) {
      monthlyData[month].average.push(meanTemps[index]);
    }
    if (feelsLikeMean[index] !== undefined) {
      monthlyData[month].feelsLike.push(feelsLikeMean[index]);
    } else if (feelsLikeMax[index] !== undefined && feelsLikeMin[index] !== undefined) {
      monthlyData[month].feelsLike.push((feelsLikeMax[index] + feelsLikeMin[index]) / 2);
    }
    if (precipitationSums[index] !== undefined) {
      monthlyData[month].precipitation.push(precipitationSums[index]);
    }
    if (sunshineDurations[index] !== undefined) {
      monthlyData[month].sunshine.push(sunshineDurations[index]);
    }
    if (windSpeedMaxes[index] !== undefined) {
      monthlyData[month].windSpeed.push(windSpeedMaxes[index]);
    }
  });

  const monthNamesList = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  return monthNamesList.map((month, index) => {
    const data = monthlyData[index];
    const avg = (arr: number[]) =>
      arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const sum = (arr: number[]) =>
      arr.length > 0 ? arr.reduce((a, b) => a + b, 0) : 0;

    const result: Record<string, string | number> = {
      month,
      high: Math.round(avg(data.high) * 10) / 10,
      low: Math.round(avg(data.low) * 10) / 10,
      average: Math.round(avg(data.average) * 10) / 10,
      feelsLike: Math.round(avg(data.feelsLike) * 10) / 10,
    };

    if (data.precipitation.length > 0) {
      result.precipitation = Math.round(avg(data.precipitation) * 10) / 10;
    }
    if (data.sunshine.length > 0) {
      result.sunshine = Math.round(avg(data.sunshine) / 3600 * 10) / 10;
    }
    if (data.windSpeed.length > 0) {
      result.windSpeed = Math.round(avg(data.windSpeed) * 10) / 10;
    }

    return result;
  });
}

const temperatureCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 30;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/cities/search", async (req, res) => {
    try {
      const { q } = citySearchSchema.parse(req.query);

      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&format=json`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch cities from geocoding API");
      }

      const data: OpenMeteoGeocodingResponse = await response.json();
      const results: GeocodingResult[] = (data.results || []).map((r) => ({
        id: r.id,
        name: r.name,
        latitude: r.latitude,
        longitude: r.longitude,
        country: r.country,
        admin1: r.admin1,
      }));

      res.json(results);
    } catch (error) {
      console.error("City search error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid search query" });
      }
      res.status(500).json({ error: "Failed to search cities" });
    }
  });

  app.get("/api/temperature", async (req, res) => {
    try {
      const { latitude, longitude, decade } = temperatureRequestSchema.parse(
        req.query
      );

      const cacheKey = `${latitude.toFixed(4)}_${longitude.toFixed(4)}_${decade}`;
      const cached = temperatureCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return res.json(cached.data);
      }

      const { startDate, endDate } = getDecadeDateRange(decade);

      const response = await fetch(
        `https://archive-api.open-meteo.com/v1/archive?` +
          `latitude=${latitude}&longitude=${longitude}` +
          `&start_date=${startDate}&end_date=${endDate}` +
          `&daily=temperature_2m_max,temperature_2m_min,temperature_2m_mean,` +
          `apparent_temperature_max,apparent_temperature_min,apparent_temperature_mean,` +
          `precipitation_sum,sunshine_duration,wind_speed_10m_max` +
          `&timezone=auto`
      );

      if (!response.ok) {
        const text = await response.text();
        console.error("Open-Meteo API error:", text);
        if (response.status === 429 || text.includes("rate limit") || text.includes("limit exceeded")) {
          return res.status(429).json({ error: "Rate limit exceeded. Please try again in a few minutes." });
        }
        throw new Error("Failed to fetch temperature data");
      }

      const data: OpenMeteoClimateResponse = await response.json();

      if (!data.daily || !data.daily.time) {
        return res.json([]);
      }

      const monthlyTemperatures = calculateMonthlyAverages(
        data.daily.time,
        data.daily.temperature_2m_max || [],
        data.daily.temperature_2m_min || [],
        data.daily.temperature_2m_mean || [],
        data.daily.apparent_temperature_max || [],
        data.daily.apparent_temperature_min || [],
        data.daily.apparent_temperature_mean || [],
        data.daily.precipitation_sum || [],
        data.daily.sunshine_duration || [],
        data.daily.wind_speed_10m_max || []
      );

      temperatureCache.set(cacheKey, { data: monthlyTemperatures, timestamp: Date.now() });
      res.json(monthlyTemperatures);
    } catch (error) {
      console.error("Temperature fetch error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid request parameters" });
      }
      res.status(500).json({ error: "Failed to fetch temperature data" });
    }
  });

  return httpServer;
}
