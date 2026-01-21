import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { CityTemperatureData, monthNames } from "@shared/schema";

interface TemperatureLineChartProps {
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

export function TemperatureLineChart({
  data,
  temperatureType,
  isFahrenheit,
}: TemperatureLineChartProps) {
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
    
    const padding = (max - min) * 0.15;
    return {
      min: Math.floor(min - padding),
      max: Math.ceil(max + padding),
    };
  }, [data, temperatureType, isFahrenheit]);

  const freezingPoint = isFahrenheit ? 32 : 0;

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
      <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke="hsl(var(--border))"
          strokeOpacity={0.5}
        />
        <XAxis
          dataKey="month"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickLine={{ stroke: "hsl(var(--border))" }}
          axisLine={{ stroke: "hsl(var(--border))" }}
        />
        <YAxis
          domain={[tempRange.min, tempRange.max]}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickLine={{ stroke: "hsl(var(--border))" }}
          axisLine={{ stroke: "hsl(var(--border))" }}
          tickFormatter={(value) => `${value}°`}
          label={{
            value: isFahrenheit ? "°F" : "°C",
            angle: -90,
            position: "insideLeft",
            fill: "hsl(var(--muted-foreground))",
            fontSize: 12,
          }}
        />
        {tempRange.min <= freezingPoint && tempRange.max >= freezingPoint && (
          <ReferenceLine
            y={freezingPoint}
            stroke="hsl(var(--primary))"
            strokeDasharray="5 5"
            strokeOpacity={0.5}
            label={{
              value: "Freezing",
              position: "right",
              fill: "hsl(var(--muted-foreground))",
              fontSize: 10,
            }}
          />
        )}
        {data.map((cityData) => (
          <Line
            key={`${cityData.city.id}-${cityData.decade}`}
            type="monotone"
            dataKey={`${cityData.city.name} (${cityData.decade})`}
            stroke={cityData.color}
            strokeWidth={3}
            dot={{
              r: 5,
              fill: cityData.color,
              strokeWidth: 2,
              stroke: "hsl(var(--background))",
            }}
            activeDot={{
              r: 7,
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
            paddingTop: "10px",
          }}
          formatter={(value) => (
            <span style={{ color: "hsl(var(--foreground))", fontSize: "12px" }}>
              {value}
            </span>
          )}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
