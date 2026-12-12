import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AlertCircle, Download, X } from 'lucide-react';
import {
  Activity,
  AiProvider,
  CalendarExportOptions,
  CurrencyCode,
  DestinationPreset,
  Itinerary,
  TripConstraints,
} from './types/travel';
import {
  DEFAULT_CONSTRAINTS,
  DESTINATION_PRESETS,
  INITIAL_ITINERARY,
} from './data/presets';
import {
  calculateDayCount,
  convertCurrencyAmount,
  evaluateItinerary,
  sortActivitiesChronologically,
} from './lib/constraints';
import { generateIcsCalendar, triggerFileDownload } from './lib/ics';
import { ConstraintsSidebar } from './components/ConstraintsSidebar';
import { SummaryMetricsBar } from './components/SummaryMetricsBar';
import { ItineraryView } from './components/ItineraryView';
import { ConstraintAuditView } from './components/ConstraintAuditView';
import { CalendarExportView } from './components/CalendarExportView';
import { FlightTicketsView } from './components/FlightTicketsView';
import { WelcomeIntro } from './components/WelcomeIntro';
import { WaymarkLogo } from './components/WaymarkLogo';

type ActiveTab = 'schedule' | 'audit' | 'flights' | 'export';

const STORAGE_KEY_PLAN = 'waymark_itinerary_v1';
const STORAGE_KEY_BASELINE = 'waymark_baseline_v1';
const STORAGE_KEY_CONSTRAINTS = 'waymark_constraints_v1';

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('schedule');
  const [provider, setProvider] = useState<AiProvider>('auto');
  const [hfConfigured, setHfConfigured] = useState(false);
  const [aviationstackConfigured, setAviationstackConfigured] = useState(false);
  const [hfModel, setHfModel] = useState('Qwen/Qwen2.5-72B-Instruct');
  const [constraints, setConstraints] = useState<TripConstraints>(() => {
    const saved = loadSaved(STORAGE_KEY_CONSTRAINTS, DEFAULT_CONSTRAINTS);
    return {
      ...DEFAULT_CONSTRAINTS,
      ...saved,
      flightCostEstimate:
        typeof saved.flightCostEstimate === 'number'
          ? saved.flightCostEstimate
          : convertCurrencyAmount(
              DEFAULT_CONSTRAINTS.flightCostEstimate,
              'USD',
              saved.currency ?? 'USD'
            ),
      hotelCostEstimate:
        typeof saved.hotelCostEstimate === 'number'
          ? saved.hotelCostEstimate
          : convertCurrencyAmount(
              DEFAULT_CONSTRAINTS.hotelCostEstimate,
              'USD',
              saved.currency ?? 'USD'
            ),
    };
  });
  const [itinerary, setItinerary] = useState<Itinerary>(() =>
    loadSaved(STORAGE_KEY_PLAN, INITIAL_ITINERARY)
  );
  const [baselineItinerary, setBaselineItinerary] = useState<Itinerary>(() =>
    loadSaved(STORAGE_KEY_BASELINE, INITIAL_ITINERARY)
  );
  const [undoHistory, setUndoHistory] = useState<Itinerary[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRepairing, setIsRepairing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exportOptions, setExportOptions] = useState<CalendarExportOptions>({
    timezone: constraints.timezone,
    includeCosts: true,
    includeNotes: true,
    includeAlarm: true,
    alarmMinutesBefore: 15,
  });

  useEffect(() => {
    fetch('/api/providers')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            huggingfaceConfigured?: boolean;
            aviationstackConfigured?: boolean;
            hfModel?: string;
          } | null
        ) => {
          if (data) {
            setHfConfigured(Boolean(data.huggingfaceConfigured));
            setAviationstackConfigured(Boolean(data.aviationstackConfigured));
            if (data.hfModel) setHfModel(data.hfModel);
          }
        }
      )
      .catch(() => {
        // ignore startup probe failure
      });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_CONSTRAINTS,
        JSON.stringify(constraints)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [constraints]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_PLAN, JSON.stringify(itinerary));
    } catch {
      // ignore storage quota errors
    }
  }, [itinerary]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_BASELINE,
        JSON.stringify(baselineItinerary)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [baselineItinerary]);

  const canReset = useMemo(
    () => JSON.stringify(itinerary) !== JSON.stringify(baselineItinerary),
    [itinerary, baselineItinerary]
  );

  const commitItineraryChange = (updater: (prev: Itinerary) => Itinerary) => {
    setItinerary((prev) => {
      const next = updater(prev);
      setUndoHistory((history) => [...history.slice(-19), prev]);
      return next;
    });
  };

  const handleUndo = () => {
    setUndoHistory((history) => {
      if (history.length === 0) return history;
      const previous = history[history.length - 1];
      setItinerary(previous);
      setHighlightedActivityId(null);
      return history.slice(0, -1);
    });
  };

  const handleResetPlan = () => {
    if (!canReset) return;
    setUndoHistory((history) => [...history.slice(-19), itinerary]);
    setItinerary(baselineItinerary);
    setHighlightedActivityId(null);
  };

  const audit = useMemo(
    () => evaluateItinerary(itinerary, constraints),
    [itinerary, constraints]
  );

  const convertItineraryCurrency = (
    plan: Itinerary,
    from: CurrencyCode,
    to: CurrencyCode
  ): Itinerary => {
    if (from === to) return plan;
    return {
      ...plan,
      currency: to,
      days: plan.days.map((day) => ({
        ...day,
        activities: day.activities.map((act) => ({
          ...act,
          estimatedCost: convertCurrencyAmount(act.estimatedCost, from, to),
        })),
      })),
    };
  };

  const handleSelectPreset = (preset: DestinationPreset) => {
    const days = calculateDayCount(constraints.startDate, constraints.endDate);
    const targetCurrency: CurrencyCode =
      constraints.currency === 'INR' ? 'INR' : preset.defaultCurrency;
    const baseDailyInTarget = convertCurrencyAmount(
      preset.recommendedDailyBudget,
      'USD',
      targetCurrency
    );
    const totalBudget = Math.round(
      baseDailyInTarget * days * (constraints.travelers / 2)
    );
    const dailyCap = Math.round(
      baseDailyInTarget * 1.15 * (constraints.travelers / 2)
    );

    if (targetCurrency !== constraints.currency) {
      setItinerary((prev) =>
        convertItineraryCurrency(prev, constraints.currency, targetCurrency)
      );
      setBaselineItinerary((prev) =>
        convertItineraryCurrency(prev, constraints.currency, targetCurrency)
      );
    }

    setConstraints((prev) => ({
      ...prev,
      destination: preset.name,
      currency: targetCurrency,
      timezone: preset.timezone,
      budget: Math.max(150, totalBudget),
      dailyBudgetCap: Math.max(75, dailyCap),
      flightCostEstimate: convertCurrencyAmount(
        prev.flightCostEstimate,
        prev.currency,
        targetCurrency
      ),
      hotelCostEstimate: convertCurrencyAmount(
        prev.hotelCostEstimate,
        prev.currency,
        targetCurrency
      ),
      mustInclude: '',
    }));
    setExportOptions((prev) => ({ ...prev, timezone: preset.timezone }));
  };

  const handleConstraintsChange = (next: TripConstraints) => {
    if (next.currency !== constraints.currency) {
      const from = constraints.currency;
      const to = next.currency;
      const convertedBudget = convertCurrencyAmount(constraints.budget, from, to);
      const convertedDailyCap = convertCurrencyAmount(
        constraints.dailyBudgetCap,
        from,
        to
      );
      const convertedFlight = convertCurrencyAmount(
        constraints.flightCostEstimate,
        from,
        to
      );
      const convertedHotel = convertCurrencyAmount(
        constraints.hotelCostEstimate,
        from,
        to
      );
      setConstraints({
        ...next,
        budget: convertedBudget,
        dailyBudgetCap: convertedDailyCap,
        flightCostEstimate: convertedFlight,
        hotelCostEstimate: convertedHotel,
      });
      setItinerary((prev) => convertItineraryCurrency(prev, from, to));
      setBaselineItinerary((prev) => convertItineraryCurrency(prev, from, to));
      setUndoHistory([]);
    } else {
      setConstraints(next);
    }

    if (next.timezone !== exportOptions.timezone) {
      setExportOptions((prev) => ({ ...prev, timezone: next.timezone }));
    }
  };

  const handleUpdateEstimates = (updates: {
    flightCostEstimate?: number;
    hotelCostEstimate?: number;
  }) => {
    setConstraints((prev) => ({
      ...prev,
      ...(updates.flightCostEstimate !== undefined
        ? { flightCostEstimate: Math.max(0, updates.flightCostEstimate) }
        : {}),
      ...(updates.hotelCostEstimate !== undefined
        ? { hotelCostEstimate: Math.max(0, updates.hotelCostEstimate) }
        : {}),
    }));
  };

  const handleSwitchToInr = () => {
    if (constraints.currency === 'INR') return;
    handleConstraintsChange({ ...constraints, currency: 'INR' });
  };

  const handleGenerateItinerary = async () => {
    setErrorMessage(null);
    setIsGenerating(true);

    try {
      const matchedPreset = DESTINATION_PRESETS.find(
        (p) =>
          p.name.toLowerCase() === constraints.destination.trim().toLowerCase() ||
          p.name.split(',')[0].toLowerCase() ===
            constraints.destination.trim().toLowerCase()
      );

      const response = await fetch('/api/itinerary/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          constraints,
          placeholderVenues: matchedPreset?.placeholderVenues ?? [],
          provider,
        }),
      });

      const payload = (await response.json()) as {
        itinerary?: Itinerary;
        error?: string;
      };

      if (!response.ok || !payload.itinerary) {
        throw new Error(
          payload.error || 'Could not generate itinerary. Please try again.'
        );
      }

      setItinerary(payload.itinerary);
      setBaselineItinerary(payload.itinerary);
      setUndoHistory([]);
      setSelectedDay('all');
      setHighlightedActivityId(null);
      setActiveTab('schedule');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unexpected generation error.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRepairWithAI = async () => {
    if (audit.allPassed) return;
    setErrorMessage(null);
    setIsRepairing(true);

    try {
      const response = await fetch('/api/itinerary/repair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itinerary, constraints, provider }),
      });

      const payload = (await response.json()) as {
        itinerary?: Itinerary;
        error?: string;
      };

      if (!response.ok || !payload.itinerary) {
        throw new Error(
          payload.error || 'Could not repair itinerary violations.'
        );
      }

      setUndoHistory((history) => [...history.slice(-19), itinerary]);
      setItinerary(payload.itinerary);
      setHighlightedActivityId(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unexpected repair error.'
      );
    } finally {
      setIsRepairing(false);
    }
  };

  const handleUpdateActivity = (dayNumber: number, updated: Activity) => {
    commitItineraryChange((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        const nextActivities = day.activities.map((a) =>
          a.id === updated.id ? updated : a
        );
        return {
          ...day,
          activities: sortActivitiesChronologically(nextActivities),
        };
      }),
    }));
  };

  const handleDeleteActivity = (dayNumber: number, activityId: string) => {
    commitItineraryChange((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          activities: day.activities.filter((a) => a.id !== activityId),
        };
      }),
    }));
  };

  const handleAddActivity = (dayNumber: number, newActivity: Activity) => {
    commitItineraryChange((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          activities: sortActivitiesChronologically([
            ...day.activities,
            newActivity,
          ]),
        };
      }),
    }));
  };

  const handleJumpToActivity = (dayNumber: number, activityId?: string) => {
    setSelectedDay(dayNumber);
    setActiveTab('schedule');
    if (activityId) {
      setHighlightedActivityId(activityId);
      window.setTimeout(() => {
        const el = document.getElementById(`activity-${activityId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  };

  const handleDownloadIcs = () => {
    const ics = generateIcsCalendar(itinerary, exportOptions);
    const slug = itinerary.destination
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    triggerFileDownload(
      ics,
      `${slug || 'travel'}-itinerary.ics`,
      'text/calendar;charset=utf-8'
    );
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'schedule', label: 'Schedule' },
    {
      id: 'audit',
      label:
        audit.violations.length > 0
          ? `Constraint Audit (${audit.violations.length})`
          : 'Constraint Audit',
    },
    { id: 'flights', label: 'Flight Tickets' },
    { id: 'export', label: 'Calendar Export' },
  ];

  return (
    <>
      <AnimatePresence>
        {showIntro && <WelcomeIntro onComplete={() => setShowIntro(false)} />}
      </AnimatePresence>

      <div className="min-h-screen flex flex-col bg-[#F4EFE4] text-[#261E18]">
      {/* Classic 3px airmail ribbon at top edge */}
      <div aria-hidden="true" className="airmail-trim h-[3px] w-full shrink-0" />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#FCF9F2]/95 backdrop-blur-xs border-b border-[#D8CEBC] px-5 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark with flight emblem + wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-[#261E18] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <WaymarkLogo size="sm" />
          <span>Waymark</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Workspace sections"
          className="flex items-center gap-6 h-full overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#234B6E] text-[#261E18]'
                    : 'border-transparent text-[#635648] hover:text-[#261E18]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .ics
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <ConstraintsSidebar
          constraints={constraints}
          provider={provider}
          hfConfigured={hfConfigured}
          hfModel={hfModel}
          onChangeProvider={setProvider}
          onChange={handleConstraintsChange}
          onSelectPreset={handleSelectPreset}
          onGenerate={handleGenerateItinerary}
          isGenerating={isGenerating}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          <SummaryMetricsBar
            itinerary={itinerary}
            constraints={constraints}
            audit={audit}
            onOpenAudit={() => setActiveTab('audit')}
            onRepairWithAI={handleRepairWithAI}
            onUpdateEstimates={handleUpdateEstimates}
            isRepairing={isRepairing}
          />

          {errorMessage && (
            <div className="mx-5 lg:mx-6 mt-5 px-4 py-3 bg-[#F9ECE9] border border-[#DFB5AD] rounded-md flex items-start justify-between gap-3 text-xs text-[#7F291E]">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#A93B2C] shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss error"
                className="text-[#8E2F23] hover:text-[#5F1D15] p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex-1">
            {activeTab === 'schedule' && (
              <ItineraryView
                itinerary={itinerary}
                constraints={constraints}
                audit={audit}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                highlightedActivityId={highlightedActivityId}
                onUpdateActivity={handleUpdateActivity}
                onDeleteActivity={handleDeleteActivity}
                onAddActivity={handleAddActivity}
                canUndo={undoHistory.length > 0}
                canReset={canReset}
                onUndo={handleUndo}
                onResetPlan={handleResetPlan}
                isLoading={isGenerating}
              />
            )}

            {activeTab === 'audit' && (
              <ConstraintAuditView
                constraints={constraints}
                audit={audit}
                onJumpToActivity={handleJumpToActivity}
                onRepairWithAI={handleRepairWithAI}
                isRepairing={isRepairing}
              />
            )}

            {activeTab === 'flights' && (
              <FlightTicketsView
                constraints={constraints}
                audit={audit}
                provider={provider}
                aviationstackConfigured={aviationstackConfigured}
                onSwitchToInr={handleSwitchToInr}
                onApplyFlightCost={(total) =>
                  handleUpdateEstimates({ flightCostEstimate: total })
                }
              />
            )}

            {activeTab === 'export' && (
              <CalendarExportView
                itinerary={itinerary}
                constraints={constraints}
                exportOptions={exportOptions}
                onChangeOptions={setExportOptions}
                onUpdateEstimates={handleUpdateEstimates}
                onDownloadIcs={handleDownloadIcs}
              />
            )}
          </div>
        </main>
      </div>
    </div>
    </>
  );
}
