import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  ExternalLink,
  RefreshCw,
  Sun,
} from 'lucide-react';
import {
  WeatherForecastResponse,
  WeatherIconType,
} from '../types/travel';

interface WeatherForecastWidgetProps {
  destination: string;
  startDate: string;
  endDate: string;
}

function toDisplayTemp(tempC: number, unit: 'C' | 'F'): string {
  const value = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return `${value}°`;
}

function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const WeatherIcon: React.FC<{ icon: WeatherIconType; className?: string }> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'sun':
      return <Sun className={`${className} text-[#C17D2A]`} />;
    case 'partly_cloudy':
      return <CloudSun className={`${className} text-[#C17D2A]`} />;
    case 'cloudy':
      return <Cloud className={`${className} text-[#7A6C5C]`} />;
    case 'rain':
      return <CloudRain className={`${className} text-[#234B6E]`} />;
    case 'snow':
      return <CloudSnow className={`${className} text-[#4C7894]`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-[#A93B2C]`} />;
    case 'fog':
      return <CloudFog className={`${className} text-[#8E7F6D]`} />;
    default:
      return <CloudSun className={`${className} text-[#C17D2A]`} />;
  }
};

export const WeatherForecastWidget: React.FC<WeatherForecastWidgetProps> = ({
  destination,
  startDate,
  endDate,
}) => {
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [forecast, setForecast] = useState<WeatherForecastResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (signal?: AbortSignal) => {
      const cleanDest = destination.trim();
      if (!cleanDest) return;
      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/weather/forecast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            destination: cleanDest,
            startDate,
            endDate,
          }),
          signal,
        });

        const payload = (await res.json()) as WeatherForecastResponse & {
          error?: string;
        };

        if (!res.ok || !payload.daily) {
          throw new Error(payload.error || 'Could not fetch live weather forecast.');
        }

        setForecast(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load destination weather.'
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [destination, startDate, endDate]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadWeather(controller.signal);
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadWeather]);

  return (
    <section
      aria-label="Destination weather forecast"
      className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]"
    >
      {/* Top Bar */}
      <div className="px-5 py-3 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="font-display text-sm font-semibold text-[#261E18]">
            Destination Weather
          </span>
          <span aria-hidden="true" className="text-[#B8A890]">
            ·
          </span>
          <span className="text-[#5C4F42]">
            {forecast?.resolvedLocation || destination}
          </span>
          {forecast && (
            <>
              <span aria-hidden="true" className="text-[#B8A890]">
                ·
              </span>
              <span className="text-[#7A6C5C]">
                {forecast.dataSource === 'google_search_grounding'
                  ? 'Google Search Grounded'
                  : 'Live Forecast'}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5 p-0.5 bg-[#E2D8C5] rounded">
            <button
              type="button"
              onClick={() => setUnit('C')}
              className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                unit === 'C'
                  ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                  : 'text-[#635648] hover:text-[#261E18]'
              }`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => setUnit('F')}
              className={`px-2 py-0.5 text-[11px] font-mono font-medium rounded transition-colors cursor-pointer ${
                unit === 'F'
                  ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                  : 'text-[#635648] hover:text-[#261E18]'
              }`}
            >
              °F
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadWeather()}
            disabled={isLoading}
            aria-label="Refresh weather forecast"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#FAF6EC] disabled:text-[#A49684] rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && !forecast && (
        <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
          <div className="xl:col-span-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-md bg-[#EAE1D0] animate-pulse shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-6 w-24 bg-[#E2D8C5] rounded animate-pulse" />
              <div className="h-3 w-44 bg-[#EAE1D0] rounded animate-pulse" />
            </div>
          </div>
          <div className="xl:col-span-8 grid grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1.5 py-1">
                <div className="h-3 w-14 bg-[#EAE1D0] rounded animate-pulse" />
                <div className="h-4 w-10 bg-[#E2D8C5] rounded animate-pulse" />
                <div className="h-3 w-12 bg-[#EAE1D0] rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && !forecast && (
        <div className="px-5 py-4 flex items-center justify-between gap-3 text-xs text-[#8E2F23]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadWeather()}
            className="px-3 py-1 font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#FAF6EC] rounded whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Populated Forecast */}
      {forecast && (
        <div>
          <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
            {/* Current Conditions */}
            <div className="xl:col-span-4 flex items-start gap-3.5 xl:border-r xl:border-dashed xl:border-[#E2D9C7] xl:pr-4">
              <div className="w-10 h-10 rounded-md bg-[#F4EFE4] border border-[#DFD5C3] flex items-center justify-center shrink-0 mt-0.5">
                <WeatherIcon icon={forecast.icon} className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold font-mono tabular-nums text-[#261E18]">
                    {toDisplayTemp(forecast.currentTempC, unit)}
                    {unit}
                  </span>
                  <span className="text-xs font-medium text-[#3C3127] truncate">
                    {forecast.condition}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#635648] font-mono tabular-nums mt-1">
                  <span>
                    Feels {toDisplayTemp(forecast.feelsLikeC, unit)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Humidity {forecast.humidityPercent}%</span>
                  <span aria-hidden="true">·</span>
                  <span>Wind {forecast.windKph} km/h</span>
                </div>
              </div>
            </div>

            {/* 5-Day Forecast Strip */}
            <div className="xl:col-span-8 grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#E6DEC9]">
              {forecast.daily.map((day) => (
                <div
                  key={day.date}
                  className="py-2 sm:py-0 sm:px-3 first:sm:pl-0 last:sm:pr-0 flex sm:flex-col items-center sm:items-start justify-between gap-1.5"
                >
                  <div className="text-xs font-medium text-[#3C3127] whitespace-nowrap">
                    {day.dayLabel}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <WeatherIcon icon={day.icon} className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-mono tabular-nums font-semibold text-[#261E18]">
                      {toDisplayTemp(day.tempHighC, unit)}
                      <span className="font-normal text-[#8B7D6B]">
                        /{toDisplayTemp(day.tempLowC, unit)}
                      </span>
                    </span>
                  </div>
                  <div className="text-[11px] text-[#635648] font-mono tabular-nums whitespace-nowrap">
                    Rain {day.precipChance}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Packing Tip & Grounded Sources */}
          <div className="px-5 py-2.5 bg-[#F4EFE4]/75 border-t border-dashed border-[#DFD5C3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <p className="text-[#5C4F42] leading-relaxed">
              <span className="font-semibold text-[#261E18]">Packing note:</span>{' '}
              {forecast.packingTip}
            </p>

            {forecast.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
                {forecast.sources
                  .filter((src) => isSafeExternalUrl(src.uri))
                  .slice(0, 2)
                  .map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#234B6E] hover:underline whitespace-nowrap"
                    >
                      <span className="truncate max-w-[160px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
