import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CityTemperatureData, monthNames } from "@shared/schema";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface TemperatureDataTableProps {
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

export function TemperatureDataTable({
  data,
  temperatureType,
  isFahrenheit,
}: TemperatureDataTableProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground p-8">
        <p className="text-center">
          Select cities to view temperature data
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="min-w-[600px] p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 bg-background z-10 w-[80px]">Month</TableHead>
              {data.map((cityData) => (
                <TableHead
                  key={`${cityData.city.id}-${cityData.decade}`}
                  className="text-center min-w-[120px]"
                >
                  <div className="flex items-center justify-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cityData.color }}
                    />
                    <span className="truncate">
                      {cityData.city.name}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-normal">
                    ({cityData.decade})
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {monthNames.map((month, index) => (
              <TableRow key={month}>
                <TableCell className="sticky left-0 bg-background z-10 font-medium">
                  {month}
                </TableCell>
                {data.map((cityData) => {
                  const temp = cityData.temperatures[index];
                  const value = temp
                    ? convertTemp(
                        temp[temperatureType as keyof typeof temp] as number,
                        isFahrenheit
                      )
                    : "—";
                  return (
                    <TableCell
                      key={`${cityData.city.id}-${cityData.decade}-${month}`}
                      className="text-center font-mono"
                    >
                      {value !== "—" ? (
                        <span
                          className="font-medium"
                          style={{ color: cityData.color }}
                        >
                          {value}°{isFahrenheit ? "F" : "C"}
                        </span>
                      ) : (
                        value
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
