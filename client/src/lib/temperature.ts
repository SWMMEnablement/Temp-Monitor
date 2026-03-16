export function convertTemp(celsius: number, toFahrenheit: boolean): number {
  if (toFahrenheit) return Math.round((celsius * 9) / 5 + 32);
  return Math.round(celsius * 10) / 10;
}

export function formatTemp(
  celsius: number,
  toFahrenheit: boolean,
  decimals = 0
): string {
  const val = convertTemp(celsius, toFahrenheit);
  const unit = toFahrenheit ? "°F" : "°C";
  return `${val}${unit}`;
}

export function convertFromDisplay(temp: number, isFahrenheit: boolean): number {
  if (isFahrenheit) return (temp - 32) * 5 / 9;
  return temp;
}

export function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
