import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Plane,
  Radio,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  AiProvider,
  CabinClass,
  ConstraintAuditReport,
  FlightSearchResponse,
  LiveFlightSearchResponse,
  TripConstraints,
} from '../types/travel';
import { ORIGIN_AIRPORT_PRESETS } from '../data/presets';
import {
  convertCurrencyAmount,
  formatCurrency,
} from '../lib/constraints';

interface FlightTicketsViewProps {
  constraints: TripConstraints;
  audit: ConstraintAuditReport;
  provider: AiProvider;
  aviationstackConfigured: boolean;
  onSwitchToInr: () => void;
  onApplyFlightCost: (totalFlightCost: number) => void;
}

type FlightViewMode = 'live_schedule' | 'fare_ideas';

const CABIN_OPTIONS: Array<{ value: CabinClass; label: string }> = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium Economy' },
  { value: 'business', label: 'Business' },
];

function buildSkyscannerUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate: string
): string {
  const query = encodeURIComponent(
    `${origin} to ${destination} flights ${departDate} ${returnDate}`
  );
  return `https://www.skyscanner.co.in/transport/flights/?q=${query}`;
}

function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatIsoTime(iso?: string): string {
  if (!iso) return '—';
  const match = /T(\d{2}:\d{2})/.exec(iso);
  if (match) return match[1];
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatStatusLabel(status: string): string {
  const clean = status.trim().toLowerCase();
  if (!clean) return 'Scheduled';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export const FlightTicketsView: React.FC<FlightTicketsViewProps> = ({
  constraints,
  audit,
  provider,
  aviationstackConfigured,
  onSwitchToInr,
  onApplyFlightCost,
}) => {
  const [mode, setMode] = useState<FlightViewMode>(
    aviationstackConfigured ? 'live_schedule' : 'fare_ideas'
  );
  const [origin, setOrigin] = useState('New Delhi (DEL)');
  const [cabin, setCabin] = useState<CabinClass>('economy');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fareResults, setFareResults] = useState<FlightSearchResponse | null>(null);
  const [liveResults, setLiveResults] = useState<LiveFlightSearchResponse | null>(null);
  const [appliedFlightId, setAppliedFlightId] = useState<string | null>(null);

  const handleSearch = async (targetMode: FlightViewMode = mode) => {
    if (!origin.trim() || !constraints.destination.trim()) return;
    setError(null);
    setIsSearching(true);

    try {
      if (targetMode === 'live_schedule') {
        const response = await fetch('/api/flights/live', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: constraints.destination.trim(),
            departDate: constraints.startDate,
            returnDate: constraints.endDate,
            currency: constraints.currency,
            cabin,
          }),
        });

        const payload = (await response.json()) as LiveFlightSearchResponse & {
          error?: string;
        };

        if (!response.ok || !payload.flights) {
          throw new Error(
            payload.error || 'Could not retrieve live Aviationstack flight schedules.'
          );
        }

        setLiveResults(payload);
      } else {
        const response = await fetch('/api/flights/ideas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            origin: origin.trim(),
            destination: constraints.destination.trim(),
            departDate: constraints.startDate,
            returnDate: constraints.endDate,
            travelers: constraints.travelers,
            currency: constraints.currency,
            cabin,
            provider,
          }),
        });

        const payload = (await response.json()) as FlightSearchResponse & {
          error?: string;
        };

        if (!response.ok || !payload.flights) {
          throw new Error(
            payload.error || 'Could not retrieve international flight fare ideas.'
          );
        }

        setFareResults(payload);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unexpected error searching international flights.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const lowestTotalFlight =
    fareResults && fareResults.flights.length > 0
      ? Math.min(...fareResults.flights.map((f) => f.estimatedTotalFare))
      : null;

  const combinedEstimate =
    lowestTotalFlight !== null ? lowestTotalFlight + audit.totalSpend : null;

  return (
    <div className="p-5 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-[#261E18] tracking-tight">
            International Flight Tickets & Live Schedules
          </h1>
          <p className="text-sm text-[#5C4F42] mt-1 max-w-2xl leading-relaxed">
            Inspect real-time operating schedules via Aviationstack or compare round-trip fare ideas for{' '}
            <span className="font-medium text-[#261E18]">
              {constraints.destination}
            </span>{' '}
            ({constraints.startDate} to {constraints.endDate}) with direct booking links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {constraints.currency !== 'INR' && (
            <button
              type="button"
              onClick={onSwitchToInr}
              className="px-3.5 py-2 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D8CEBC] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              Switch to INR (₹)
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#EAE1D0] rounded-md">
            <button
              type="button"
              onClick={() => {
                setMode('live_schedule');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'live_schedule'
                  ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                  : 'text-[#635648] hover:text-[#261E18]'
              }`}
            >
              Aviationstack Live
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('fare_ideas');
                setError(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'fare_ideas'
                  ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                  : 'text-[#635648] hover:text-[#261E18]'
              }`}
            >
              Fare Ideas ({constraints.currency})
            </button>
          </div>
        </div>
      </div>

      {/* Aviationstack secret setup notice when not yet added to Secrets */}
      {mode === 'live_schedule' && !aviationstackConfigured && (
        <div className="px-4 py-3 bg-[#FBF3E2] border border-[#DFC79A] rounded-md text-xs text-[#70440D] leading-relaxed">
          To fetch live Aviationstack flight schedules, save your key in{' '}
          <span className="font-semibold">Settings &gt; Secrets</span> as{' '}
          <code className="font-mono font-semibold">AVIATIONSTACK_API_KEY</code>.
          Your key stays strictly on the server and is never exposed in browser code.
        </div>
      )}

      {/* Search Configuration Panel */}
      <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 space-y-4 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="origin-airport-input"
              className="text-xs font-semibold text-[#3C3127]"
            >
              Departure City / Airport
            </label>
            <span className="text-xs text-[#635648] font-mono tabular-nums">
              {constraints.travelers}{' '}
              {constraints.travelers === 1 ? 'traveler' : 'travelers'} ·{' '}
              {constraints.currency}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ORIGIN_AIRPORT_PRESETS.map((hub) => {
              const active =
                origin.trim().toLowerCase() === hub.label.toLowerCase();
              return (
                <button
                  key={hub.code}
                  type="button"
                  onClick={() => setOrigin(hub.label)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#261E18] text-[#FCF9F2] border-[#261E18]'
                      : 'bg-[#FAF6EC] text-[#3C3127] border-[#D8CEBC] hover:bg-[#EFE8D9]/70'
                  }`}
                >
                  {hub.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-1">
          <div className="md:col-span-5">
            <label
              htmlFor="origin-airport-input"
              className="block text-xs text-[#635648] mb-1"
            >
              Custom departure city or 3-letter IATA code
            </label>
            <input
              id="origin-airport-input"
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., Mumbai (BOM) or Kochi (COK)"
              className="w-full px-3 py-2 text-sm text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
            />
          </div>

          <div className="md:col-span-4">
            <span className="block text-xs text-[#635648] mb-1">
              Cabin class
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE1D0] rounded-md">
              {CABIN_OPTIONS.map((opt) => {
                const active = cabin === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCabin(opt.value)}
                    className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                        : 'text-[#635648] hover:text-[#261E18]'
                    }`}
                  >
                    {opt.label === 'Premium Economy' ? 'Prem. Eco' : opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              onClick={() => handleSearch(mode)}
              disabled={isSearching || !origin.trim()}
              className="w-full py-2.5 px-4 text-xs font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] disabled:bg-[#C6B89E] rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {isSearching ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Loading...
                </>
              ) : mode === 'live_schedule' ? (
                <>
                  <Radio className="w-3.5 h-3.5" />
                  Fetch Live Flights
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  Find Fare Ideas
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="px-4 py-3 bg-[#F9ECE9] border border-[#DFB5AD] rounded-md flex items-start gap-2.5 text-xs text-[#7F291E]">
          <AlertCircle className="w-4 h-4 text-[#A93B2C] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isSearching && (
        <div className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg divide-y divide-[#EAE1D0]">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="h-4 w-48 bg-[#E2D8C5] rounded animate-pulse" />
                <div className="h-3 w-72 max-w-full bg-[#EAE1D0] rounded animate-pulse" />
                <div className="h-3 w-96 max-w-full bg-[#EAE1D0] rounded animate-pulse" />
              </div>
              <div className="space-y-2 sm:text-right shrink-0">
                <div className="h-5 w-28 bg-[#E2D8C5] rounded animate-pulse sm:ml-auto" />
                <div className="h-8 w-36 bg-[#EAE1D0] rounded animate-pulse sm:ml-auto" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODE 1: LIVE AVIATIONSTACK SCHEDULES */}
      {!isSearching && mode === 'live_schedule' && !liveResults && (
        <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg px-6 py-10 text-center space-y-3 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
          <div className="w-10 h-10 rounded-lg bg-[#EFE8D9] text-[#234B6E] border border-[#D8CEBC] flex items-center justify-center mx-auto">
            <Radio className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[#261E18]">
            Real-Time Aviationstack Flight Feed
          </h2>
          <p className="text-xs text-[#5C4F42] max-w-md mx-auto leading-relaxed">
            Query live international flight numbers, departure/arrival terminals, gates, and scheduled times for{' '}
            <span className="font-medium text-[#261E18]">{origin}</span> →{' '}
            <span className="font-medium text-[#261E18]">
              {constraints.destination}
            </span>
            .
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleSearch('live_schedule')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              Fetch Live Schedules
            </button>
          </div>
        </section>
      )}

      {!isSearching && mode === 'live_schedule' && liveResults && (
        <div className="space-y-5">
          <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
            <div className="space-y-1">
              <div className="text-xs font-mono tabular-nums text-[#635648]">
                Aviationstack Live Feed · {liveResults.departureIata} →{' '}
                {liveResults.arrivalIata} · {liveResults.flights.length} flights
              </div>
              <p className="text-sm text-[#3C3127] leading-relaxed">
                {liveResults.note}
              </p>
            </div>

            <a
              href={buildSkyscannerUrl(
                liveResults.departureIata,
                liveResults.arrivalIata,
                constraints.startDate,
                constraints.endDate
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#261E18] hover:bg-[#3C3127] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Book {liveResults.departureIata} → {liveResults.arrivalIata}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </section>

          <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
            <div className="px-5 py-3.5 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#261E18]">
                Operating Flights ({liveResults.flights.length})
              </h2>
              <span className="text-xs text-[#635648] font-mono tabular-nums">
                Updated {new Date(liveResults.searchedAt).toLocaleTimeString()}
              </span>
            </div>

            {liveResults.flights.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-[#635648]">
                No active flights returned right now for this airport pair. Try switching to Fare Ideas or another departure hub.
              </div>
            ) : (
              <div className="divide-y divide-[#EAE1D0]">
                {liveResults.flights.map((flight) => (
                  <div
                    key={flight.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F4EFE4]/55 transition-colors"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <span className="font-mono font-semibold text-[#261E18]">
                          {flight.flightIata}
                        </span>
                        <span aria-hidden="true" className="text-[#B8A890]">
                          ·
                        </span>
                        <span className="font-semibold text-[#261E18]">
                          {flight.airlineName}
                        </span>
                        <span aria-hidden="true" className="text-[#B8A890]">
                          ·
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            flight.status === 'active' || flight.status === 'landed'
                              ? 'text-[#2E6A4C]'
                              : flight.status === 'cancelled'
                                ? 'text-[#A93B2C]'
                                : 'text-[#5C4F42]'
                          }`}
                        >
                          {formatStatusLabel(flight.status)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C4F42] font-mono tabular-nums">
                        <span>
                          {flight.departureIata}{' '}
                          {formatIsoTime(flight.departureScheduled)}
                          {flight.departureTerminal
                            ? ` (T${flight.departureTerminal}` +
                              (flight.departureGate ? ` · G${flight.departureGate})` : ')')
                            : ''}
                        </span>
                        <span aria-hidden="true">→</span>
                        <span>
                          {flight.arrivalIata}{' '}
                          {formatIsoTime(flight.arrivalScheduled)}
                          {flight.arrivalTerminal
                            ? ` (T${flight.arrivalTerminal})`
                            : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{flight.flightDate}</span>
                      </div>

                      <div className="text-xs text-[#635648]">
                        {flight.departureAirport} → {flight.arrivalAirport}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isSafeExternalUrl(flight.bookingUrl) && (
                        <a
                          href={flight.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#261E18] hover:bg-[#3C3127] rounded-md transition-colors whitespace-nowrap"
                        >
                          Google Flights
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <a
                        href={buildSkyscannerUrl(
                          liveResults.departureIata,
                          liveResults.arrivalIata,
                          constraints.startDate,
                          constraints.endDate
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap"
                      >
                        Skyscanner
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* MODE 2: FARE IDEAS (INR & GLOBAL) */}
      {!isSearching && mode === 'fare_ideas' && !fareResults && (
        <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg px-6 py-10 text-center space-y-3 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
          <div className="w-10 h-10 rounded-lg bg-[#EFE8D9] text-[#234B6E] border border-[#D8CEBC] flex items-center justify-center mx-auto">
            <Plane className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[#261E18]">
            Ready to compare international fares
          </h2>
          <p className="text-xs text-[#5C4F42] max-w-md mx-auto leading-relaxed">
            Compare indicative round-trip international fares from{' '}
            <span className="font-medium text-[#261E18]">{origin}</span> to{' '}
            <span className="font-medium text-[#261E18]">
              {constraints.destination}
            </span>{' '}
            in {constraints.currency} & Indian INR (₹), apply them to your spending chart, and book directly.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleSearch('fare_ideas')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Find International Fare Ideas
            </button>
          </div>
        </section>
      )}

      {!isSearching && mode === 'fare_ideas' && fareResults && (
        <div className="space-y-5">
          {/* Summary + Combined Budget Fit */}
          <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs text-[#635648] font-mono tabular-nums">
                {fareResults.origin} → {fareResults.destination} ·{' '}
                {fareResults.departDate} to {fareResults.returnDate} ·{' '}
                {fareResults.travelers}{' '}
                {fareResults.travelers === 1 ? 'traveler' : 'travelers'}
              </div>
              <p className="text-sm text-[#3C3127] leading-relaxed">
                {fareResults.summary}
              </p>
            </div>

            {combinedEstimate !== null && (
              <div className="lg:text-right shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-dashed border-[#D8CEBC] font-mono tabular-nums">
                <div className="text-xs text-[#635648] font-sans">
                  Est. Ground Plan + Lowest Flight
                </div>
                <div className="text-lg font-semibold text-[#261E18] mt-0.5">
                  {formatCurrency(combinedEstimate, fareResults.currency)}
                </div>
                {fareResults.currency !== 'INR' && (
                  <div className="text-xs text-[#635648]">
                    ≈{' '}
                    {formatCurrency(
                      convertCurrencyAmount(
                        combinedEstimate,
                        fareResults.currency,
                        'INR'
                      ),
                      'INR'
                    )}{' '}
                    total
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Ticket Ideas List */}
          <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
            <div className="px-5 py-3.5 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#261E18]">
                International Ticket Options ({fareResults.flights.length})
              </h2>
              <span className="text-xs text-[#635648]">
                Indicative round-trip fares · verify live availability on booking site
              </span>
            </div>

            <div className="divide-y divide-[#EAE1D0]">
              {fareResults.flights.map((flight) => {
                const skyscannerUrl = buildSkyscannerUrl(
                  flight.departureAirport || fareResults.origin,
                  flight.arrivalAirport || fareResults.destination,
                  fareResults.departDate,
                  fareResults.returnDate
                );

                return (
                  <div
                    key={flight.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5 hover:bg-[#F4EFE4]/55 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="font-display text-base font-semibold text-[#261E18]">
                        {flight.airline}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C4F42] font-mono tabular-nums">
                        <span className="font-medium text-[#261E18]">
                          {flight.route}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{flight.stops}</span>
                        <span aria-hidden="true">·</span>
                        <span>{flight.duration}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{flight.cabin}</span>
                      </div>

                      <p className="text-xs text-[#3C3127] leading-relaxed pt-1">
                        {flight.highlights}
                      </p>

                      <p className="text-xs text-[#635648] leading-relaxed">
                        Booking tip: {flight.bookingTip}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 shrink-0">
                      <div className="lg:text-right font-mono tabular-nums">
                        <div className="text-lg font-semibold text-[#261E18]">
                          {formatCurrency(
                            flight.estimatedFarePerPerson,
                            flight.currency
                          )}
                          <span className="text-xs font-normal text-[#635648] font-sans">
                            {' '}
                            / person
                          </span>
                        </div>
                        {flight.currency !== 'INR' && (
                          <div className="text-xs text-[#5C4F42]">
                            ≈ {formatCurrency(flight.estimatedFareInrPerPerson, 'INR')}{' '}
                            / person
                          </div>
                        )}
                        {fareResults.travelers > 1 && (
                          <div className="text-[11px] text-[#635648] mt-0.5">
                            Total ({fareResults.travelers}):{' '}
                            {formatCurrency(
                              flight.estimatedTotalFare,
                              flight.currency
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyFlightCost(flight.estimatedTotalFare);
                            setAppliedFlightId(flight.id);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                            appliedFlightId === flight.id
                              ? 'bg-[#E9F3EC] text-[#22523A] border-[#B7D0C0]'
                              : 'bg-[#FCF9F2] text-[#3C3127] border-[#D2C6B1] hover:bg-[#EFE8D9]/70'
                          }`}
                        >
                          {appliedFlightId === flight.id && (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          {appliedFlightId === flight.id
                            ? 'Applied to Chart'
                            : 'Use in Chart'}
                        </button>

                        {isSafeExternalUrl(flight.bookingUrl) && (
                          <a
                            href={flight.bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#261E18] hover:bg-[#3C3127] rounded-md transition-colors whitespace-nowrap"
                          >
                            Google Flights
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        <a
                          href={skyscannerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap"
                        >
                          Skyscanner
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Grounded Live Search Sources */}
          {fareResults.sources.length > 0 && (
            <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 space-y-2.5 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
              <h3 className="text-xs font-semibold text-[#3C3127]">
                Live Search References & Booking Sources
              </h3>
              <ul className="space-y-1.5">
                {fareResults.sources
                  .filter((src) => isSafeExternalUrl(src.uri))
                  .map((src) => (
                    <li key={src.uri} className="text-xs">
                      <a
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#234B6E] hover:underline break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span>{src.title}</span>
                      </a>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
