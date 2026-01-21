import { useState, useCallback, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Search, X, MapPin } from "lucide-react";
import { CitySearchResult } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CitySearchProps {
  onSelectCity: (city: CitySearchResult) => void;
  placeholder?: string;
}

export function CitySearch({ onSelectCity, placeholder = "Search for a city..." }: CitySearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedSearch = useCallback((query: string) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const { data: results, isLoading } = useQuery<CitySearchResult[]>({
    queryKey: ["/api/cities/search", debouncedQuery],
    queryFn: async () => {
      const response = await fetch(`/api/cities/search?q=${encodeURIComponent(debouncedQuery)}`);
      if (!response.ok) {
        throw new Error("Failed to search cities");
      }
      return response.json();
    },
    enabled: debouncedQuery.length >= 2,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    debouncedSearch(value);
  };

  const handleSelectCity = (city: CitySearchResult) => {
    onSelectCity(city);
    setSearchQuery("");
    setDebouncedQuery("");
    setIsFocused(false);
  };

  const handleClear = () => {
    setSearchQuery("");
    setDebouncedQuery("");
  };

  const showResults = isFocused && debouncedQuery.length >= 2;

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          data-testid="input-city-search"
          type="search"
          placeholder={placeholder}
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          className="pl-9 pr-8"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-clear-search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showResults && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-popover border border-popover-border rounded-md shadow-lg z-50 overflow-hidden">
          <ScrollArea className="max-h-[200px]">
            {isLoading ? (
              <div className="p-2 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2 p-2">
                    <Skeleton className="h-4 w-4 rounded" />
                    <Skeleton className="h-4 flex-1" />
                  </div>
                ))}
              </div>
            ) : results && results.length > 0 ? (
              <div className="py-1">
                {results.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover-elevate transition-colors"
                    data-testid={`button-city-result-${city.id}`}
                  >
                    <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-medium truncate">{city.name}</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {city.admin1 ? `${city.admin1}, ` : ""}{city.country}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-sm text-muted-foreground">
                No cities found
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
