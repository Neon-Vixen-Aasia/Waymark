import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {
  Activity,
  ActivityCategory,
  ConstraintAuditReport,
  DayPlan,
  Itinerary,
  TripConstraints,
} from '../types/travel';
import {
  formatCurrency,
  formatMinutesToDuration,
  parseTimeToMinutes,
  sortActivitiesChronologically,
} from '../lib/constraints';
import { WeatherForecastWidget } from './WeatherForecastWidget';

interface ItineraryViewProps {
  itinerary: Itinerary;
  constraints: TripConstraints;
  audit: ConstraintAuditReport;
  selectedDay: number | 'all';
  onSelectDay: (day: number | 'all') => void;
  highlightedActivityId: string | null;
  onUpdateActivity: (dayNumber: number, updated: Activity) => void;
  onDeleteActivity: (dayNumber: number, activityId: string) => void;
  onAddActivity: (dayNumber: number, newActivity: Activity) => void;
  canUndo: boolean;
  canReset: boolean;
  onUndo: () => void;
  onResetPlan: () => void;
  isLoading: boolean;
}

const CATEGORIES: ActivityCategory[] = [
  'sightseeing',
  'dining',
  'museum',
  'nature',
  'culture',
  'shopping',
  'transit',
  'rest',
];

function formatDateLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  itinerary,
  constraints,
  audit,
  selectedDay,
  onSelectDay,
  highlightedActivityId,
  onUpdateActivity,
  onDeleteActivity,
  onAddActivity,
  canUndo,
  canReset,
  onUndo,
  onResetPlan,
  isLoading,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addingToDay, setAddingToDay] = useState<number | null>(null);
  const [draft, setDraft] = useState<Activity | null>(null);

  const startEditing = (activity: Activity) => {
    setAddingToDay(null);
    setEditingId(activity.id);
    setDraft({ ...activity });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setAddingToDay(null);
    setDraft(null);
  };

  const saveEditing = (dayNumber: number) => {
    if (!draft) return;
    const cleaned: Activity = {
      ...draft,
      title: draft.title.trim() || 'Untitled Activity',
      neighborhood: draft.neighborhood.trim() || 'Central',
      estimatedCost: Math.max(0, Math.round(Number(draft.estimatedCost) || 0)),
    };
    if (addingToDay === dayNumber) {
      onAddActivity(dayNumber, cleaned);
    } else {
      onUpdateActivity(dayNumber, cleaned);
    }
    setEditingId(null);
    setAddingToDay(null);
    setDraft(null);
  };

  const handleQuickAdd = (day: DayPlan) => {
    const sorted = sortActivitiesChronologically(day.activities);
    const last = sorted[sorted.length - 1];
    let defaultStart = constraints.dayStartTime;
    let defaultEnd = '10:30';

    if (last) {
      const lastEndMin = parseTimeToMinutes(last.endTime) ?? 600;
      const gap = Math.max(constraints.minTransitMinutes, 15);
      const startMin = Math.min(22 * 60, lastEndMin + gap);
      const endMin = Math.min(23 * 60 + 30, startMin + 60);
      defaultStart = `${String(Math.floor(startMin / 60)).padStart(2, '0')}:${String(
        startMin % 60
      ).padStart(2, '0')}`;
      defaultEnd = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(
        endMin % 60
      ).padStart(2, '0')}`;
    }

    const newAct: Activity = {
      id: `d${day.dayNumber}-custom-${Date.now().toString(36)}`,
      title: 'New Custom Stop',
      category: 'sightseeing',
      neighborhood: last?.neighborhood ?? 'Central',
      startTime: defaultStart,
      endTime: defaultEnd,
      estimatedCost: 25,
      openingHoursStart: '08:00',
      openingHoursEnd: '21:00',
      notes: 'Custom stop added to itinerary.',
    };

    setEditingId(null);
    setAddingToDay(day.dayNumber);
    setDraft(newAct);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <div className="h-6 w-64 bg-[#E2D8C5] rounded animate-pulse" />
          <div className="h-4 w-96 max-w-full bg-[#EAE1D0] rounded animate-pulse" />
        </div>
        {[1, 2].map((d) => (
          <div
            key={d}
            className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-dashed border-[#D8CEBC] bg-[#EFE8D9]/70 flex justify-between">
              <div className="h-4 w-56 bg-[#E2D8C5] rounded animate-pulse" />
              <div className="h-4 w-24 bg-[#E2D8C5] rounded animate-pulse" />
            </div>
            <div className="divide-y divide-[#EAE1D0]">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="px-5 py-4 flex items-center gap-6">
                  <div className="h-4 w-24 bg-[#EAE1D0] rounded animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-52 bg-[#E2D8C5] rounded animate-pulse" />
                    <div className="h-3 w-80 max-w-full bg-[#EAE1D0] rounded animate-pulse" />
                  </div>
                  <div className="h-4 w-14 bg-[#EAE1D0] rounded animate-pulse shrink-0" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const visibleDays =
    selectedDay === 'all'
      ? itinerary.days
      : itinerary.days.filter((d) => d.dayNumber === selectedDay);

  const query = searchQuery.trim().toLowerCase();

  return (
    <div className="p-5 lg:p-6 space-y-5">
      {/* Plan Heading & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-[#261E18] tracking-tight text-balance">
            {itinerary.title}
          </h1>
          <p className="text-sm text-[#5C4F42] mt-1 max-w-2xl leading-relaxed">
            {itinerary.summary}
          </p>
        </div>

        {/* Search & Revert Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canUndo && (
            <button
              type="button"
              onClick={() => {
                cancelEditing();
                onUndo();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D8CEBC] hover:bg-[#EFE8D9]/70 hover:border-[#B8A890] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
          )}

          {canReset && (
            <button
              type="button"
              onClick={() => {
                cancelEditing();
                onResetPlan();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D8CEBC] hover:bg-[#EFE8D9]/70 hover:border-[#B8A890] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Plan
            </button>
          )}

          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 text-[#8B7D6B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter stops or areas..."
              className="w-full pl-9 pr-3 py-2 text-xs text-[#261E18] bg-[#FCF9F2] border border-[#D8CEBC] rounded-md focus:outline-none focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
            />
          </div>
        </div>
      </div>

      {/* Live Destination Weather Forecast */}
      <WeatherForecastWidget
        destination={constraints.destination}
        startDate={constraints.startDate}
        endDate={constraints.endDate}
      />

      {/* Day Filter Segmented Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectDay('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedDay === 'all'
              ? 'bg-[#261E18] text-[#FCF9F2] border-[#261E18]'
              : 'bg-[#FCF9F2] text-[#3C3127] border-[#D8CEBC] hover:bg-[#EFE8D9]/70'
          }`}
        >
          All Days ({itinerary.days.length})
        </button>

        {itinerary.days.map((day) => {
          const dayViolations = audit.violations.filter(
            (v) => v.dayNumber === day.dayNumber
          ).length;
          const active = selectedDay === day.dayNumber;
          return (
            <button
              key={day.dayNumber}
              type="button"
              onClick={() => onSelectDay(day.dayNumber)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-[#261E18] text-[#FCF9F2] border-[#261E18]'
                  : 'bg-[#FCF9F2] text-[#3C3127] border-[#D8CEBC] hover:bg-[#EFE8D9]/70'
              }`}
            >
              <span>
                Day {day.dayNumber} · {formatDateLabel(day.date)}
              </span>
              {dayViolations > 0 && (
                <AlertTriangle
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-[#E5B96F]' : 'text-[#A93B2C]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Days List */}
      <div className="space-y-5">
        {visibleDays.map((day) => {
          const sorted = sortActivitiesChronologically(day.activities);
          const filtered = query
            ? sorted.filter(
                (a) =>
                  a.title.toLowerCase().includes(query) ||
                  a.neighborhood.toLowerCase().includes(query) ||
                  a.category.toLowerCase().includes(query) ||
                  a.notes.toLowerCase().includes(query)
              )
            : sorted;

          const dayStat = audit.dailyTotals.find(
            (d) => d.dayNumber === day.dayNumber
          );
          const dayCostOver =
            constraints.enforceDailyCap &&
            (dayStat?.cost ?? 0) > constraints.dailyBudgetCap;

          return (
            <section
              key={day.dayNumber}
              className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]"
            >
              {/* Day Header */}
              <div className="px-5 py-3.5 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#635648] font-mono tabular-nums">
                    <span className="font-semibold text-[#261E18]">
                      Day {day.dayNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateLabel(day.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{day.date}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#261E18] mt-0.5">
                    {day.theme}
                  </h2>
                </div>

                <div className="flex items-center gap-5 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div
                      className={`text-sm font-semibold ${
                        dayCostOver ? 'text-[#A93B2C]' : 'text-[#261E18]'
                      }`}
                    >
                      {formatCurrency(dayStat?.cost ?? 0, constraints.currency)}
                    </div>
                    <div className="text-[11px] text-[#635648]">
                      {formatMinutesToDuration(dayStat?.activeMinutes ?? 0)} active
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickAdd(day)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#FAF6EC] hover:border-[#B8A890] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Stop
                  </button>
                </div>
              </div>

              {/* Activities Table/Timeline */}
              {filtered.length === 0 && addingToDay !== day.dayNumber ? (
                <div className="px-5 py-8 text-center text-sm text-[#635648]">
                  {query
                    ? `No stops match "${searchQuery}" on Day ${day.dayNumber}.`
                    : `No activities scheduled yet for Day ${day.dayNumber}.`}
                </div>
              ) : (
                <div className="divide-y divide-[#EAE1D0]">
                  {filtered.map((activity, idx) => {
                    const startMin = parseTimeToMinutes(activity.startTime);
                    const endMin = parseTimeToMinutes(activity.endTime);
                    const durationMin =
                      startMin !== null && endMin !== null && endMin > startMin
                        ? endMin - startMin
                        : 0;

                    const itemViolations =
                      audit.activityViolations[activity.id] ?? [];
                    const isEditing = editingId === activity.id && draft !== null;
                    const isHighlighted = highlightedActivityId === activity.id;

                    // Compute gap before this item (using full sorted day list)
                    const prev = idx > 0 ? filtered[idx - 1] : null;
                    const prevEndMin = prev ? parseTimeToMinutes(prev.endTime) : null;
                    const gapMin =
                      prev && prevEndMin !== null && startMin !== null
                        ? startMin - prevEndMin
                        : null;

                    const sameArea =
                      prev &&
                      prev.neighborhood.trim().toLowerCase() ===
                        activity.neighborhood.trim().toLowerCase();
                    const requiredGap = sameArea
                      ? Math.min(10, constraints.minTransitMinutes)
                      : constraints.minTransitMinutes;
                    const gapIssue =
                      gapMin !== null && (gapMin < 0 || gapMin < requiredGap);

                    return (
                      <React.Fragment key={activity.id}>
                        {/* Transit Gap Strip between consecutive stops */}
                        {!query && gapMin !== null && prev && (
                          <div
                            className={`px-5 py-1.5 text-[11px] font-mono tabular-nums flex items-center justify-between ${
                              gapMin < 0
                                ? 'bg-[#F9ECE9] text-[#8E2F23]'
                                : gapIssue
                                  ? 'bg-[#FBF3E2] text-[#8A5410]'
                                  : 'bg-[#F4EFE4]/75 text-[#635648]'
                            }`}
                          >
                            <span>
                              {gapMin < 0
                                ? `Time overlap: ${Math.abs(gapMin)}m collision between ${prev.endTime} and ${activity.startTime}`
                                : `${gapMin}m transit buffer · ${prev.neighborhood} → ${activity.neighborhood}`}
                              {gapMin >= 0 && gapIssue
                                ? ` (below ${requiredGap}m rule)`
                                : ''}
                            </span>
                            {prev.transitNotes && (
                              <span className="hidden md:inline text-[#7A6C5C] font-sans truncate max-w-md">
                                {prev.transitNotes}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Activity Row or Inline Editor */}
                        {isEditing && draft ? (
                          <div className="px-5 py-4 bg-[#EEF2F5]/75 space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                              <div className="md:col-span-5">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Activity title
                                </label>
                                <input
                                  type="text"
                                  value={draft.title}
                                  onChange={(e) =>
                                    setDraft({ ...draft, title: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="md:col-span-3">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Neighborhood
                                </label>
                                <input
                                  type="text"
                                  value={draft.neighborhood}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      neighborhood: e.target.value,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Category
                                </label>
                                <select
                                  value={draft.category}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      category: e.target.value as ActivityCategory,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 text-xs bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                >
                                  {CATEGORIES.map((c) => (
                                    <option key={c} value={c}>
                                      {capitalize(c)}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Cost ({constraints.currency})
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.estimatedCost}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      estimatedCost: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-12 gap-3">
                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Start time
                                </label>
                                <input
                                  type="time"
                                  value={draft.startTime}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      startTime: e.target.value,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  End time
                                </label>
                                <input
                                  type="time"
                                  value={draft.endTime}
                                  onChange={(e) =>
                                    setDraft({ ...draft, endTime: e.target.value })
                                  }
                                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Venue opens
                                </label>
                                <input
                                  type="time"
                                  value={draft.openingHoursStart ?? ''}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      openingHoursStart: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="md:col-span-2">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Venue closes
                                </label>
                                <input
                                  type="time"
                                  value={draft.openingHoursEnd ?? ''}
                                  onChange={(e) =>
                                    setDraft({
                                      ...draft,
                                      openingHoursEnd: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>

                              <div className="col-span-2 md:col-span-4">
                                <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                                  Notes
                                </label>
                                <input
                                  type="text"
                                  value={draft.notes}
                                  onChange={(e) =>
                                    setDraft({ ...draft, notes: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={cancelEditing}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/60 rounded-md whitespace-nowrap cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditing(day.dayNumber)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md whitespace-nowrap cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Save Changes
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            id={`activity-${activity.id}`}
                            className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-6 transition-colors ${
                              isHighlighted
                                ? 'bg-[#E5EDF2]/70'
                                : itemViolations.length > 0
                                  ? 'bg-[#F9ECE9]/45 hover:bg-[#F9ECE9]/70'
                                  : 'hover:bg-[#F4EFE4]/55'
                            }`}
                          >
                            {/* Column 1: Time Slot */}
                            <div className="sm:w-32 shrink-0 font-mono tabular-nums">
                              <div className="text-sm font-medium text-[#261E18]">
                                {activity.startTime} – {activity.endTime}
                              </div>
                              <div className="text-[11px] text-[#635648] mt-0.5">
                                {formatMinutesToDuration(durationMin)}
                              </div>
                            </div>

                            {/* Column 2: Details (Unboxed metadata discipline) */}
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-[#261E18]">
                                {activity.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#635648] mt-0.5">
                                <span>{capitalize(activity.category)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{activity.neighborhood}</span>
                                {activity.openingHoursStart &&
                                  activity.openingHoursEnd && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums">
                                        Hours {activity.openingHoursStart}–
                                        {activity.openingHoursEnd}
                                      </span>
                                    </>
                                  )}
                              </div>

                              {activity.notes && (
                                <p className="text-xs text-[#5C4F42] mt-1.5 leading-relaxed">
                                  {activity.notes}
                                </p>
                              )}

                              {itemViolations.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {itemViolations.map((v) => (
                                    <div
                                      key={v.id}
                                      className="flex items-start gap-1.5 text-xs text-[#8E2F23]"
                                    >
                                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                                      <span>{v.detail}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Column 3: Cost & Row Actions */}
                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                              <div className="text-sm font-semibold font-mono tabular-nums text-[#261E18]">
                                {formatCurrency(
                                  activity.estimatedCost,
                                  constraints.currency
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEditing(activity)}
                                  aria-label={`Edit ${activity.title}`}
                                  className="p-1.5 text-[#635648] hover:text-[#261E18] hover:bg-[#EAE1D0] rounded transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeleteActivity(day.dayNumber, activity.id)
                                  }
                                  aria-label={`Delete ${activity.title}`}
                                  className="p-1.5 text-[#635648] hover:text-[#A93B2C] hover:bg-[#F9ECE9] rounded transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Inline Draft Row when adding a new stop */}
                  {addingToDay === day.dayNumber && draft && (
                    <div className="px-5 py-4 bg-[#EEF2F5]/75 space-y-3">
                      <div className="text-xs font-semibold text-[#1D3E5C]">
                        New stop for Day {day.dayNumber}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-5">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Activity title
                          </label>
                          <input
                            type="text"
                            value={draft.title}
                            onChange={(e) =>
                              setDraft({ ...draft, title: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 text-sm bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Neighborhood
                          </label>
                          <input
                            type="text"
                            value={draft.neighborhood}
                            onChange={(e) =>
                              setDraft({ ...draft, neighborhood: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 text-sm bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Category
                          </label>
                          <select
                            value={draft.category}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                category: e.target.value as ActivityCategory,
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {capitalize(c)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Cost ({constraints.currency})
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={draft.estimatedCost}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                estimatedCost: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-12 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Start time
                          </label>
                          <input
                            type="time"
                            value={draft.startTime}
                            onChange={(e) =>
                              setDraft({ ...draft, startTime: e.target.value })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            End time
                          </label>
                          <input
                            type="time"
                            value={draft.endTime}
                            onChange={(e) =>
                              setDraft({ ...draft, endTime: e.target.value })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Venue opens
                          </label>
                          <input
                            type="time"
                            value={draft.openingHoursStart ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                openingHoursStart: e.target.value || undefined,
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Venue closes
                          </label>
                          <input
                            type="time"
                            value={draft.openingHoursEnd ?? ''}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                openingHoursEnd: e.target.value || undefined,
                              })
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>

                        <div className="col-span-2 md:col-span-4">
                          <label className="block text-[11px] font-medium text-[#5C4F42] mb-1">
                            Notes
                          </label>
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              setDraft({ ...draft, notes: e.target.value })
                            }
                            className="w-full px-2.5 py-1.5 text-xs bg-[#FCF9F2] border border-[#C6B89E] rounded-md focus:outline-none focus:border-[#234B6E]"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/60 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditing(day.dayNumber)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save Stop
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
