import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  CalendarExportOptions,
  Itinerary,
  TripConstraints,
} from '../types/travel';
import { COMMON_TIMEZONES } from '../data/presets';
import {
  generateCsvSchedule,
  generateIcsCalendar,
  triggerFileDownload,
} from '../lib/ics';
import { CostBreakdownChart } from './CostBreakdownChart';

interface CalendarExportViewProps {
  itinerary: Itinerary;
  constraints: TripConstraints;
  exportOptions: CalendarExportOptions;
  onChangeOptions: (next: CalendarExportOptions) => void;
  onUpdateEstimates: (updates: {
    flightCostEstimate?: number;
    hotelCostEstimate?: number;
  }) => void;
  onDownloadIcs: () => void;
}

export const CalendarExportView: React.FC<CalendarExportViewProps> = ({
  itinerary,
  constraints,
  exportOptions,
  onChangeOptions,
  onUpdateEstimates,
  onDownloadIcs,
}) => {
  const [copied, setCopied] = useState(false);

  const icsContent = useMemo(
    () => generateIcsCalendar(itinerary, exportOptions),
    [itinerary, exportOptions]
  );

  const totalEvents = itinerary.days.reduce(
    (sum, d) => sum + d.activities.length,
    0
  );

  const slug = itinerary.destination
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(icsContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked in sandbox
    }
  };

  const handleDownloadCsv = () => {
    const csv = generateCsvSchedule(itinerary);
    triggerFileDownload(
      csv,
      `${slug || 'travel'}-itinerary.csv`,
      'text/csv;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    triggerFileDownload(
      JSON.stringify(itinerary, null, 2),
      `${slug || 'travel'}-itinerary.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <div className="p-5 lg:p-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-[#261E18] tracking-tight">
          Calendar Export (.ics)
        </h1>
        <p className="text-sm text-[#5C4F42] mt-1 max-w-2xl leading-relaxed">
          Export all {totalEvents} scheduled stops as a standards-compliant RFC 5545 iCalendar file ready for Apple Calendar, Google Calendar, or Microsoft Outlook.
        </p>
      </div>

      <CostBreakdownChart
        itinerary={itinerary}
        constraints={constraints}
        onUpdateEstimates={onUpdateEstimates}
        variant="export"
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Export Settings */}
        <section className="xl:col-span-5 bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 space-y-5 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#261E18]">
              Calendar Settings
            </h2>
            <p className="text-xs text-[#635648] mt-0.5">
              Customize timezone and metadata written into each VEVENT block.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="ics-timezone"
                className="block text-xs font-medium text-[#3C3127] mb-1"
              >
                Event timezone (TZID)
              </label>
              <select
                id="ics-timezone"
                value={exportOptions.timezone}
                onChange={(e) =>
                  onChangeOptions({ ...exportOptions, timezone: e.target.value })
                }
                className="w-full px-3 py-2 text-xs font-mono text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:bg-[#FCF9F2] focus:border-[#234B6E] focus:ring-1 focus:ring-[#234B6E]"
              >
                {!COMMON_TIMEZONES.includes(
                  exportOptions.timezone as (typeof COMMON_TIMEZONES)[number]
                ) && (
                  <option value={exportOptions.timezone}>
                    {exportOptions.timezone}
                  </option>
                )}
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs text-[#3C3127]">
                  Include estimated cost in description
                </span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeCosts}
                  onChange={(e) =>
                    onChangeOptions({
                      ...exportOptions,
                      includeCosts: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#C6B89E] accent-[#234B6E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs text-[#3C3127]">
                  Include venue notes and transit tips
                </span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeNotes}
                  onChange={(e) =>
                    onChangeOptions({
                      ...exportOptions,
                      includeNotes: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#C6B89E] accent-[#234B6E]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs text-[#3C3127]">
                  Add calendar alert reminder (VALARM)
                </span>
                <input
                  type="checkbox"
                  checked={exportOptions.includeAlarm}
                  onChange={(e) =>
                    onChangeOptions({
                      ...exportOptions,
                      includeAlarm: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-[#C6B89E] accent-[#234B6E]"
                />
              </label>

              {exportOptions.includeAlarm && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label
                    htmlFor="alarm-minutes"
                    className="text-xs text-[#635648]"
                  >
                    Reminder lead time
                  </label>
                  <select
                    id="alarm-minutes"
                    value={exportOptions.alarmMinutesBefore}
                    onChange={(e) =>
                      onChangeOptions({
                        ...exportOptions,
                        alarmMinutesBefore: Number(e.target.value),
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-mono text-[#261E18] bg-[#FAF6EC] border border-[#D2C6B1] rounded-md focus:outline-none focus:border-[#234B6E]"
                  >
                    <option value={10}>10 min before</option>
                    <option value={15}>15 min before</option>
                    <option value={30}>30 min before</option>
                    <option value={60}>60 min before</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-dashed border-[#DFD5C3] pt-4 space-y-2.5">
            <button
              type="button"
              onClick={onDownloadIcs}
              className="w-full py-2.5 px-4 text-sm font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download .ics Calendar
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="py-2 px-3 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Download CSV
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="py-2 px-3 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                Download JSON
              </button>
            </div>
          </div>
        </section>

        {/* Right: Warm Archival Typewriter Preview */}
        <section className="xl:col-span-7 bg-[#221B15] border border-[#3B3026] rounded-lg overflow-hidden shadow-[0_1px_3px_rgba(38,30,24,0.14)]">
          <div className="px-4 py-3 border-b border-[#3B3026] flex items-center justify-between gap-3">
            <div className="text-xs font-mono text-[#D8CCB8] truncate">
              {slug || 'travel'}-itinerary.ics · {totalEvents} VEVENT blocks
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#F2EBD9] bg-[#362C22] hover:bg-[#473A2D] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#7BB895]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy .ics
                </>
              )}
            </button>
          </div>
          <pre className="p-4 text-[11px] leading-relaxed font-mono text-[#EFE7D6] overflow-x-auto max-h-[540px] overflow-y-auto">
            {icsContent}
          </pre>
        </section>
      </div>
    </div>
  );
};
