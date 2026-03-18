import { useState, useEffect, useRef } from "react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { MapPin, Loader2, Search, AlertCircle } from "lucide-react";

const GEOAPIFY_KEY = import.meta.env.VITE_GEOAPIFY_KEY || "";

interface GeoapifyResult {
  formatted: string;
  name: string;
  housenumber?: string;
  street?: string;
  city?: string;
  state?: string;
  state_code?: string;
  postcode?: string;
  country?: string;
  country_code?: string;
  lat: number;
  lon: number;
  result_type: string;
}

interface GeoapifyResponse {
  results: GeoapifyResult[];
}

interface LocationInputProps {
  address: string;
  city: string;
  state: string;
  zipCode: string;
  onChange: (values: { 
    address: string; 
    city: string; 
    state: string; 
    zipCode: string; 
    location: string;
    latitude?: number;
    longitude?: number;
  }) => void;
  showAddress?: boolean;
  required?: boolean;
}

export function LocationInput({ 
  address, 
  city, 
  state, 
  zipCode, 
  onChange, 
  showAddress = true,
  required = true 
}: LocationInputProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<GeoapifyResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedDisplay, setSelectedDisplay] = useState("");
  const [error, setError] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (city || state || zipCode) {
      const parts = [];
      if (address) parts.push(address);
      if (city) parts.push(city);
      if (state) parts.push(state);
      if (zipCode) parts.push(zipCode);
      setSelectedDisplay(parts.join(", "));
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    if (!GEOAPIFY_KEY) {
      setError("Geoapify API key not configured. Please add VITE_GEOAPIFY_KEY to your .env file.");
      return;
    }

    setIsLoading(true);
    setError("");
    
    try {
      const response = await fetch(
        `https://api.geoapify.com/v1/geocode/autocomplete?` +
        `text=${encodeURIComponent(query)}&` +
        `filter=countrycode:us&` +
        `format=json&` +
        `limit=5&` +
        `apiKey=${GEOAPIFY_KEY}`
      );
      
      if (response.ok) {
        const data: GeoapifyResponse = await response.json();
        if (data.results && data.results.length > 0) {
          setSuggestions(data.results);
          setShowSuggestions(true);
        } else {
          setSuggestions([]);
          setShowSuggestions(true);
        }
      } else if (response.status === 401 || response.status === 403) {
        setError("Invalid Geoapify API key. Please check your VITE_GEOAPIFY_KEY.");
        setSuggestions([]);
      } else {
        setError("Failed to fetch addresses. Please try again.");
        setSuggestions([]);
      }
    } catch (err) {
      console.error("Geoapify geocoding error:", err);
      setError("Network error. Please check your connection.");
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setSelectedDisplay("");
    setError("");
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  const handleSelectSuggestion = (result: GeoapifyResult) => {
    let streetAddress = "";
    if (result.housenumber && result.street) {
      streetAddress = `${result.housenumber} ${result.street}`;
    } else if (result.street) {
      streetAddress = result.street;
    }

    const cityName = result.city || "";
    const stateName = result.state_code || result.state || "";
    const postalCode = result.postcode || "";
    
    setSelectedDisplay(result.formatted);
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);

    const location = [streetAddress, cityName, stateName, postalCode]
      .filter(Boolean)
      .join(", ");

    onChange({
      address: streetAddress,
      city: cityName,
      state: stateName,
      zipCode: postalCode,
      location,
      latitude: result.lat,
      longitude: result.lon,
    });
  };

  const handleClear = () => {
    setSelectedDisplay("");
    setSearchQuery("");
    setSuggestions([]);
    setError("");
    onChange({
      address: "",
      city: "",
      state: "",
      zipCode: "",
      location: "",
    });
  };

  const [manualMode, setManualMode] = useState(!GEOAPIFY_KEY);

  if (manualMode) {
    return (
      <div className="space-y-4" ref={wrapperRef}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4" />
            <span>Enter your location</span>
          </div>
          {GEOAPIFY_KEY && (
            <button
              type="button"
              onClick={() => setManualMode(false)}
              className="text-sm text-primary hover:underline"
            >
              Use address search
            </button>
          )}
        </div>

        {!GEOAPIFY_KEY && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <strong>Address search not configured.</strong>
              <p className="mt-1">To enable address autocomplete:</p>
              <ol className="list-decimal list-inside mt-2 space-y-1">
                <li>Get a free API key at <a href="https://myprojects.geoapify.com/" target="_blank" rel="noopener noreferrer" className="underline">geoapify.com</a></li>
                <li>Create a <code className="bg-amber-100 px-1 rounded">.env</code> file in the static folder</li>
                <li>Add: <code className="bg-amber-100 px-1 rounded">VITE_GEOAPIFY_KEY=your_key</code></li>
                <li>Restart the dev server</li>
              </ol>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">City {required && <span className="text-red-500">*</span>}</Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => {
                const newCity = e.target.value;
                onChange({
                  address,
                  city: newCity,
                  state,
                  zipCode,
                  location: [address, newCity, state, zipCode].filter(Boolean).join(", "),
                });
              }}
              placeholder="Enter city"
              required={required}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="state">State {required && <span className="text-red-500">*</span>}</Label>
            <Input
              id="state"
              value={state}
              onChange={(e) => {
                const newState = e.target.value.toUpperCase().slice(0, 2);
                onChange({
                  address,
                  city,
                  state: newState,
                  zipCode,
                  location: [address, city, newState, zipCode].filter(Boolean).join(", "),
                });
              }}
              placeholder="e.g., VA"
              maxLength={2}
              required={required}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="zipCode">Zip Code {required && <span className="text-red-500">*</span>}</Label>
            <Input
              id="zipCode"
              value={zipCode}
              onChange={(e) => {
                const newZip = e.target.value.replace(/\D/g, "").slice(0, 5);
                onChange({
                  address,
                  city,
                  state,
                  zipCode: newZip,
                  location: [address, city, state, newZip].filter(Boolean).join(", "),
                });
              }}
              placeholder="12345"
              maxLength={5}
              required={required}
            />
          </div>

          {showAddress && (
            <div className="space-y-2">
              <Label htmlFor="address">Street Address (Optional)</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => {
                  const newAddress = e.target.value;
                  onChange({
                    address: newAddress,
                    city,
                    state,
                    zipCode,
                    location: [newAddress, city, state, zipCode].filter(Boolean).join(", "),
                  });
                }}
                placeholder="123 Main St"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2" ref={wrapperRef}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="w-4 h-4" />
          <span>Start typing your address to search</span>
        </div>
        <button
          type="button"
          onClick={() => setManualMode(true)}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Enter manually
        </button>
      </div>

      <Label htmlFor="location-search">
        Location {required && <span className="text-red-500">*</span>}
      </Label>
      
      <div className="relative">
        {selectedDisplay ? (
          <div className="flex items-center gap-2">
            <div className="flex-1 p-3 bg-muted rounded-md text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <span>{selectedDisplay}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Change
            </button>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="location-search"
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                placeholder="Search for an address, city, or zip code..."
                className="pl-10 pr-10"
                autoComplete="off"
              />
              {isLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
              )}
            </div>

            {error && (
              <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                {suggestions.map((result, index) => (
                  <button
                    key={`${result.formatted}-${index}`}
                    type="button"
                    onClick={() => handleSelectSuggestion(result)}
                    className="w-full px-4 py-3 text-left text-sm hover:bg-muted transition-colors border-b last:border-b-0 flex items-start gap-3"
                  >
                    <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                    <span>{result.formatted}</span>
                  </button>
                ))}
              </div>
            )}

            {showSuggestions && searchQuery.length >= 3 && suggestions.length === 0 && !isLoading && !error && (
              <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg p-4 text-sm text-muted-foreground">
                No addresses found. Try a different search or <button type="button" onClick={() => setManualMode(true)} className="text-primary underline">enter manually</button>.
              </div>
            )}
          </>
        )}
      </div>

      {(city || state || zipCode) && (
        <div className="grid grid-cols-3 gap-4 mt-4 p-3 bg-muted/50 rounded-md text-sm">
          <div>
            <span className="text-muted-foreground block text-xs">City</span>
            <span>{city || "—"}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs">State</span>
            <span>{state || "—"}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs">Zip Code</span>
            <span>{zipCode || "—"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
