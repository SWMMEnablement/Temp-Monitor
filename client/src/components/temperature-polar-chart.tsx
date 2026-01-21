import { useMemo } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { CityTemperatureData, monthNames } from "@shared/schema";

interface TemperaturePolarChartProps {
  data: CityTemperatureData[];
  temperatureType: string;
  isFahrenheit: boolean;
}

function convertTemp(celsius: number, toFahrenheit: boolean): number {
  if (toFahrenheit) {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
}

export function TemperaturePolarChart({
  data,
  temperatureType,
  isFahrenheit,
}: TemperaturePolarChartProps) {
  const chartData = useMemo(() => {
    return monthNames.map((month, index) => {
      const dataPoint: Record<string, string | number> = { month };
      
      data.forEach((cityData) => {
        const temp = cityData.temperatures[index];
        if (temp) {
          const value = temp[temperatureType as keyof typeof temp] as number;
          dataPoint[`${cityData.city.name} (${cityData.decade})`] = convertTemp(
            value,
            isFahrenheit
          );
        }
      });
      
      return dataPoint;
    });
  }, [data, temperatureType, isFahrenheit]);

  const tempRange = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    
    data.forEach((cityData) => {
      cityData.temperatures.forEach((temp) => {
        const value = temp[temperatureType as keyof typeof temp] as number;
        const converted = convertTemp(value, isFahrenheit);
        min = Math.min(min, converted);
        max = Math.max(max, converted);
      });
    });
    
    if (min === Infinity) {
      return { min: 0, max: 100 };
    }
    
    const padding = (max - min) * 0.1;
    return {
      min: Math.floor(min - padding),
      max: Math.ceil(max + padding),
    };
  }, [data, temperatureType, isFahrenheit]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p className="text-center">
          Select cities to compare their temperature patterns
        </p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
        <PolarGrid 
          stroke="hsl(var(--border))"
          strokeOpacity={0.5}
        />
        <PolarAngleAxis
          dataKey="month"
          tick={{ 
            fill: "hsl(var(--muted-foreground))", 
            fontSize: 12,
            fontWeight: 500
          }}
          tickLine={false}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[tempRange.min, tempRange.max]}
          tick={{ 
            fill: "hsl(var(--muted-foreground))", 
            fontSize: 10 
          }}
          tickFormatter={(value) => `${value}°`}
          axisLine={false}
        />
        {data.map((cityData) => (
          <Radar
            key={`${cityData.city.id}-${cityData.decade}`}
            name={`${cityData.city.name} (${cityData.decade})`}
            dataKey={`${cityData.city.name} (${cityData.decade})`}
            stroke={cityData.color}
            fill={cityData.color}
            fillOpacity={0.1}
            strokeWidth={2}
            dot={{
              r: 4,
              fill: cityData.color,
              strokeWidth: 0,
            }}
            activeDot={{
              r: 6,
              fill: cityData.color,
              strokeWidth: 2,
              stroke: "hsl(var(--background))",
            }}
          />
        ))}
        <Tooltip
          contentStyle={{
            backgroundColor: "hsl(var(--popover))",
            border: "1px solid hsl(var(--popover-border))",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
          labelStyle={{
            color: "hsl(var(--popover-foreground))",
            fontWeight: 600,
            marginBottom: "4px",
          }}
          itemStyle={{
            color: "hsl(var(--popover-foreground))",
            fontSize: "12px",
          }}
          formatter={(value: number) => [`${value}°${isFahrenheit ? "F" : "C"}`, ""]}
        />
        <Legend
          wrapperStyle={{
            paddingTop: "20px",
          }}
          formatter={(value) => (
            <span style={{ color: "hsl(var(--foreground))", fontSize: "12px" }}>
              {value}
            </span>
          )}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
