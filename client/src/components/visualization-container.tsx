import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TemperaturePolarChart } from "./temperature-polar-chart";
import { TemperatureLineChart } from "./temperature-line-chart";
import { TemperatureDataTable } from "./temperature-data-table";
import { CityTemperatureData } from "@shared/schema";
import { Loader2, BarChart3, LineChartIcon, TableIcon, RotateCcw } from "lucide-react";

interface VisualizationContainerProps {
  data: CityTemperatureData[];
  temperatureType: string;
  isFahrenheit: boolean;
  isLoading: boolean;
}

export function VisualizationContainer({
  data,
  temperatureType,
  isFahrenheit,
  isLoading,
}: VisualizationContainerProps) {
  const [activeView, setActiveView] = useState<"polar" | "line" | "table">("polar");

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between gap-4 p-3 border-b border-card-border flex-wrap">
        <Tabs value={activeView} onValueChange={(v) => setActiveView(v as "polar" | "line" | "table")}>
          <TabsList>
            <TabsTrigger value="polar" className="gap-1.5" data-testid="tab-polar">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Radial</span>
            </TabsTrigger>
            <TabsTrigger value="line" className="gap-1.5" data-testid="tab-line">
              <LineChartIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Line</span>
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5" data-testid="tab-table">
              <TableIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Table</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {activeView === "polar" && (
            <div className="flex items-center gap-1">
              <RotateCcw className="h-3 w-3" />
              <span>Drag to rotate</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative min-h-0">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm z-10">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Loading temperature data...</span>
            </div>
          </div>
        )}

        <div className="h-full p-4">
          {activeView === "polar" && (
            <TemperaturePolarChart
              data={data}
              temperatureType={temperatureType}
              isFahrenheit={isFahrenheit}
            />
          )}
          {activeView === "line" && (
            <TemperatureLineChart
              data={data}
              temperatureType={temperatureType}
              isFahrenheit={isFahrenheit}
            />
          )}
          {activeView === "table" && (
            <TemperatureDataTable
              data={data}
              temperatureType={temperatureType}
              isFahrenheit={isFahrenheit}
            />
          )}
        </div>
      </div>

      <div className="p-3 border-t border-card-border text-center">
        <p className="text-xs text-muted-foreground">
          Temperature data from{" "}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Open-Meteo API
          </a>
          {" | "}Heights represent °{isFahrenheit ? "F" : "C"}
        </p>
      </div>
    </Card>
  );
}
