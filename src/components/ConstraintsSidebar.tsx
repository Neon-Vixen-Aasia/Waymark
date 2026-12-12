import React from 'react';
import { RefreshCw } from 'lucide-react';
import {
  AiProvider,
  CurrencyCode,
  DestinationPreset,
  PaceLevel,
  TripConstraints,
} from '../types/travel';
import {
  CURRENCY_SYMBOLS,
  DESTINATION_PRESETS,
  INTEREST_OPTIONS,
} from '../data/presets';
import { calculateDayCount } from '../lib/constraints';

interface ConstraintsSidebarProps {
  constraints: TripConstraints;
  provider: AiProvider;
  hfConfigured: boolean;
  hfModel: string;
  onChangeProvider: (provider: AiProvider) => void;
  onChange: (next: TripConstraints) => void;
  onSelectPreset: (preset: DestinationPreset) => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'CAD', 'GBP', 'JPY'];

const PACE_OPTIONS: Array<{ value: PaceLevel; label: string; cap: string }> = [
  { value: 'relaxed', label: 'Relaxed', cap: '≤ 6h/d' },
  { value: 'balanced', label: 'Balanced', cap: '≤ 8.5h/d' },
  { value: 'packed', label: 'Packed', cap: '≤ 11h/d' },
];

export const ConstraintsSidebar: React.FC<ConstraintsSidebarProps> = ({
  constraints,
  provider,
  hfConfigured,
  hfModel,
  onChangeProvider,
  onChange,
  onSelectPreset,
  onGenerate,
  isGenerating,
}) => {
  const dayCount = calculateDayCount(constraints.startDate, constraints.endDate);
  const symbol = CURRENCY_SYMBOLS[constraints.currency];

  const updateField = <K extends keyof TripConstraints>(
    key: K,
    value: TripConstraints[K]
  ) => {
    onChange({ ...constraints, [key]: value });
  };

  const toggleInterest = (interest: string) => {
    const exists = constraints.interests.includes(interest);
    const next = exists
      ? constraints.interests.filter((item) => item !== interest)
      : [...constraints.interests, interest];
    updateField('interests', next);
  };

  return (
    <aside className="w-full lg:w-[348px] shrink-0 bg-[#FCF9F2] border-b lg:border-b-0 lg:border-r border-[#D8CEBC] flex flex-col">
      <div className="p-5 border-b border-dashed border-[#D8CEBC] bg-[#EFE8D9]/55">
        <h2 className="font-display text-lg font-semibold text-[#261E18] tracking-tight">
          Trip Constraints
        </h2>
        <p className="text-xs text-[#635648] mt-1 leading-relaxed">
          Define hard budget and schedule bounds. Changes re-verify the active itinerary immediately.
        </p>
      </div>

      <div className="p-5 space-y-6 overflow-y-auto flex-1">
        {/* Destination & Presets */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="destination-input"
              className="text-xs font-semibold text-[#3C3127]"
            >
              Destination
            </label>
            <span className="text-xs text-[#7A6C5C]">Offline placeholder pools</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {DESTINATION_PRESETS.map((preset) => {
              const active =
                constraints.destination.trim().toLowerCase() ===
                preset.name.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`px-2.5 py-2 text-xs font-medium rounded-md border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? 'bg-[#261E18] text-[#FCF9F2] border-[#261E18]'
                      : 'bg-[#FAF6EC] text-[#3C3127] border-[#D8CEBC] hover:border-[#B8A890] hover:bg-[#EFE8D9]/70'
                  }`}
                >
                  {preset.name.split(',')[0]}
                </button>
              );
            })}
          </div>

          <input
            id="destination-input"
            type="text"
            value={constraints.destination}
            onChange={(e) => updateField('destination', e.target.value)}
            placeholder="e.g., Kyoto, Japan or Vienna, Austria"
            className="w-full px-3 py-2 text-sm text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
          />
        </section>

        <div className="border-t border-dashed border-[#E2D9C7]" />

        {/* Dates */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#3C3127]">Dates</span>
            <span className="text-xs font-mono tabular-nums text-[#635648]">
              {dayCount} {dayCount === 1 ? 'day' : 'days'} (max 10)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="start-date"
                className="block text-xs text-[#635648] mb-1"
              >
                Start date
              </label>
              <input
                id="start-date"
                type="date"
                value={constraints.startDate}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  const nextEnd =
                    nextStart > constraints.endDate ? nextStart : constraints.endDate;
                  onChange({ ...constraints, startDate: nextStart, endDate: nextEnd });
                }}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>

            <div>
              <label
                htmlFor="end-date"
                className="block text-xs text-[#635648] mb-1"
              >
                End date
              </label>
              <input
                id="end-date"
                type="date"
                min={constraints.startDate}
                value={constraints.endDate}
                onChange={(e) => updateField('endDate', e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>
          </div>
        </section>

        <div className="border-t border-dashed border-[#E2D9C7]" />

        {/* Budget Rules */}
        <section className="space-y-3">
          <span className="block text-xs font-semibold text-[#3C3127]">
            Budget Constraints
          </span>

          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6">
              <label
                htmlFor="total-budget"
                className="block text-xs text-[#635648] mb-1"
              >
                Total ceiling ({symbol})
              </label>
              <input
                id="total-budget"
                type="number"
                min={50}
                step={constraints.currency === 'INR' || constraints.currency === 'JPY' ? 1000 : 25}
                value={constraints.budget}
                onChange={(e) =>
                  updateField('budget', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>

            <div className="col-span-3">
              <label
                htmlFor="currency-select"
                className="block text-xs text-[#635648] mb-1"
              >
                Currency
              </label>
              <select
                id="currency-select"
                value={constraints.currency}
                onChange={(e) =>
                  updateField('currency', e.target.value as CurrencyCode)
                }
                className="w-full px-2 py-2 text-xs font-mono text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-3">
              <label
                htmlFor="travelers-input"
                className="block text-xs text-[#635648] mb-1"
              >
                People
              </label>
              <input
                id="travelers-input"
                type="number"
                min={1}
                max={12}
                value={constraints.travelers}
                onChange={(e) =>
                  updateField(
                    'travelers',
                    Math.max(1, Math.min(12, Number(e.target.value) || 1))
                  )
                }
                className="w-full px-2.5 py-2 text-sm font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs text-[#3C3127]">
                Enforce per-day spend cap
              </span>
              <input
                type="checkbox"
                checked={constraints.enforceDailyCap}
                onChange={(e) => updateField('enforceDailyCap', e.target.checked)}
                className="h-4 w-4 rounded border-[#C6B89E] accent-[#234B6E]"
              />
            </label>

            {constraints.enforceDailyCap && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="daily-cap"
                  className="text-xs text-[#635648] whitespace-nowrap"
                >
                  Max / day ({symbol})
                </label>
                <input
                  id="daily-cap"
                  type="number"
                  min={25}
                  step={constraints.currency === 'INR' || constraints.currency === 'JPY' ? 500 : 10}
                  value={constraints.dailyBudgetCap}
                  onChange={(e) =>
                    updateField(
                      'dailyBudgetCap',
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
                />
              </div>
            )}
          </div>
        </section>

        <div className="border-t border-dashed border-[#E2D9C7]" />

        {/* Schedule & Time Window Rules */}
        <section className="space-y-3">
          <span className="block text-xs font-semibold text-[#3C3127]">
            Time & Pacing Rules
          </span>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="day-start-time"
                className="block text-xs text-[#635648] mb-1"
              >
                Earliest start
              </label>
              <input
                id="day-start-time"
                type="time"
                value={constraints.dayStartTime}
                onChange={(e) => updateField('dayStartTime', e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>

            <div>
              <label
                htmlFor="day-end-time"
                className="block text-xs text-[#635648] mb-1"
              >
                Latest end
              </label>
              <input
                id="day-end-time"
                type="time"
                value={constraints.dayEndTime}
                onChange={(e) => updateField('dayEndTime', e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="transit-buffer"
                className="text-xs text-[#635648]"
              >
                Minimum transit buffer
              </label>
              <span className="text-xs font-mono tabular-nums text-[#261E18] font-medium">
                {constraints.minTransitMinutes} min
              </span>
            </div>
            <input
              id="transit-buffer"
              type="range"
              min={0}
              max={60}
              step={5}
              value={constraints.minTransitMinutes}
              onChange={(e) =>
                updateField('minTransitMinutes', Number(e.target.value))
              }
              className="w-full accent-[#234B6E] cursor-pointer"
            />
          </div>

          <div>
            <span className="block text-xs text-[#635648] mb-1.5">
              Daily pace limit
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EAE1D0] rounded-md">
              {PACE_OPTIONS.map((opt) => {
                const active = constraints.pace === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateField('pace', opt.value)}
                    className={`px-2 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                        : 'text-[#635648] hover:text-[#261E18]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#635648] mt-1 font-mono tabular-nums">
              {PACE_OPTIONS.find((p) => p.value === constraints.pace)?.cap} active scheduled time
            </p>
          </div>
        </section>

        <div className="border-t border-dashed border-[#E2D9C7]" />

        {/* Preferences */}
        <section className="space-y-3">
          <span className="block text-xs font-semibold text-[#3C3127]">
            Focus Areas
          </span>
          <div className="flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.map((interest) => {
              const selected = constraints.interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-[#E5EDF2] text-[#1D3E5C] border-[#B6C9D8] font-medium'
                      : 'bg-[#FAF6EC] text-[#5C4F42] border-[#D8CEBC] hover:bg-[#EFE8D9]/70'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="must-include"
              className="block text-xs text-[#635648] mb-1"
            >
              Must-include notes (optional)
            </label>
            <textarea
              id="must-include"
              rows={2}
              value={constraints.mustInclude}
              onChange={(e) => updateField('mustInclude', e.target.value)}
              placeholder="e.g., Afternoon museum visit, vegetarian dinner"
              className="w-full px-2.5 py-2 text-xs text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E] resize-none"
            />
          </div>
        </section>
      </div>

      {/* Sticky Footer Action + Model Source Selector */}
      <div className="p-4 border-t border-dashed border-[#D8CEBC] bg-[#EFE8D9]/70 space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-[#3C3127]">
              AI Model Source
            </span>
            <span className="text-[11px] text-[#635648] truncate max-w-[170px]">
              {provider === 'huggingface' || (provider === 'auto' && hfConfigured)
                ? hfModel.split('/').pop()
                : 'Gemini Free Tier'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#E2D8C5] rounded-md">
            {(
              [
                { value: 'auto', label: 'Auto' },
                { value: 'huggingface', label: 'Hugging Face' },
                { value: 'gemini', label: 'Gemini Free' },
              ] as const
            ).map((opt) => {
              const active = provider === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeProvider(opt.value)}
                  className={`px-1.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                      : 'text-[#635648] hover:text-[#261E18]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {provider === 'huggingface' && !hfConfigured && (
            <p className="text-[11px] text-[#8A5410] mt-1.5 leading-snug">
              Add a free <code className="font-mono">HF_TOKEN</code> in Settings &gt; Secrets to call open-source Hugging Face models.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating || !constraints.destination.trim()}
          className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] disabled:bg-[#C6B89E] disabled:cursor-not-allowed rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
          {isGenerating ? 'Building & Verifying...' : 'Generate Itinerary'}
        </button>
      </div>
    </aside>
  );
};
