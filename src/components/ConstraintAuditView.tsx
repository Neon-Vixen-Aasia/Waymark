import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MinusCircle,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  ConstraintAuditReport,
  TripConstraints,
} from '../types/travel';
import { PACE_LIMITS_MINUTES } from '../data/presets';
import { formatCurrency, formatMinutesToDuration } from '../lib/constraints';

interface ConstraintAuditViewProps {
  constraints: TripConstraints;
  audit: ConstraintAuditReport;
  onJumpToActivity: (dayNumber: number, activityId?: string) => void;
  onRepairWithAI: () => void;
  isRepairing: boolean;
}

export const ConstraintAuditView: React.FC<ConstraintAuditViewProps> = ({
  constraints,
  audit,
  onJumpToActivity,
  onRepairWithAI,
  isRepairing,
}) => {
  const paceCapMin = PACE_LIMITS_MINUTES[constraints.pace];

  return (
    <div className="p-5 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-semibold text-[#261E18] tracking-tight">
            Constraint-Satisfaction Audit
          </h1>
          <p className="text-sm text-[#5C4F42] mt-1 max-w-2xl leading-relaxed">
            Deterministic verification across budget ceilings, active day windows, overlap collisions, transit buffers, placeholder venue hours, and daily pace limits.
          </p>
        </div>

        {!audit.allPassed && (
          <button
            type="button"
            onClick={onRepairWithAI}
            disabled={isRepairing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#FCF9F2] bg-[#234B6E] hover:bg-[#1B3A56] disabled:bg-[#C6B89E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            {isRepairing ? 'Repairing Itinerary...' : 'Auto-Fix Violations with AI'}
          </button>
        )}
      </div>

      {/* Rule Evaluation Matrix */}
      <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
        <div className="px-5 py-3.5 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC] flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#261E18]">
            Rule Verification Ledger
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#635648]">
            {audit.passedCount} / {audit.activeRuleCount} active rules passed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2D9C7] text-xs font-medium text-[#635648]">
                <th className="py-2.5 px-5">Constraint Rule</th>
                <th className="py-2.5 px-4">Target Specification</th>
                <th className="py-2.5 px-4">Measured Actual</th>
                <th className="py-2.5 px-5 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE1D0] text-sm">
              {audit.rules.map((rule) => (
                <tr key={rule.ruleId} className="hover:bg-[#F4EFE4]/55">
                  <td className="py-3 px-5 font-medium text-[#261E18]">
                    {rule.label}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#5C4F42]">
                    {rule.target}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#261E18]">
                    {rule.actual}
                  </td>
                  <td className="py-3 px-5 text-right">
                    {rule.status === 'pass' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E6A4C]">
                        <CheckCircle2 className="w-4 h-4" />
                        Passed
                      </span>
                    )}
                    {rule.status === 'fail' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A93B2C]">
                        <XCircle className="w-4 h-4" />
                        Failed ({rule.violations.length})
                      </span>
                    )}
                    {rule.status === 'skipped' && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#8B7D6B]">
                        <MinusCircle className="w-4 h-4" />
                        Disabled
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Violations List */}
      {audit.violations.length > 0 ? (
        <section className="bg-[#FCF9F2] border border-[#DFB5AD] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
          <div className="px-5 py-3.5 bg-[#F9ECE9] border-b border-dashed border-[#DFB5AD] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#7F291E]">
              <AlertTriangle className="w-4 h-4 text-[#A93B2C]" />
              Active Constraint Violations ({audit.violations.length})
            </div>
            <span className="text-xs text-[#8E2F23]">
              Edit items inline or run AI auto-repair
            </span>
          </div>

          <div className="divide-y divide-[#EAE1D0]">
            {audit.violations.map((v) => (
              <div
                key={v.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#261E18]">
                    {v.summary}
                  </div>
                  <p className="text-xs text-[#5C4F42] mt-0.5 leading-relaxed">
                    {v.detail}
                  </p>
                </div>

                {v.dayNumber && (
                  <button
                    type="button"
                    onClick={() => onJumpToActivity(v.dayNumber!, v.activityId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3C3127] bg-[#FCF9F2] border border-[#D2C6B1] hover:bg-[#EFE8D9]/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect Day {v.dayNumber}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="bg-[#FCF9F2] border border-[#B7D0C0] rounded-lg px-5 py-4 flex items-start gap-3 shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
          <CheckCircle2 className="w-5 h-5 text-[#2E6A4C] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#261E18]">
              All active constraints satisfied
            </h3>
            <p className="text-xs text-[#5C4F42] mt-0.5 leading-relaxed">
              Every day fits inside your {formatCurrency(constraints.budget, constraints.currency)}{' '}
              budget ceiling, respects {constraints.dayStartTime}–{constraints.dayEndTime} active hours, maintains required transit gaps, and stays within placeholder venue opening times.
            </p>
          </div>
        </section>
      )}

      {/* Per-Day Breakdown Ledger */}
      <section className="bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg overflow-hidden shadow-[0_1px_2px_rgba(38,30,24,0.04)]">
        <div className="px-5 py-3.5 bg-[#EFE8D9]/75 border-b border-dashed border-[#D8CEBC]">
          <h2 className="font-display text-base font-semibold text-[#261E18]">
            Daily Budget & Active Hours Breakdown
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2D9C7] text-xs font-medium text-[#635648]">
                <th className="py-2.5 px-5">Day</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4 text-right">Stops</th>
                <th className="py-2.5 px-4 text-right">Active Time</th>
                <th className="py-2.5 px-4 text-right">Daily Spend</th>
                <th className="py-2.5 px-5 text-right">Day Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE1D0] text-sm font-mono tabular-nums">
              {audit.dailyTotals.map((day) => {
                const capExceeded =
                  constraints.enforceDailyCap && day.cost > constraints.dailyBudgetCap;
                const paceExceeded = day.activeMinutes > paceCapMin;
                const dayIssues = audit.violations.filter(
                  (v) => v.dayNumber === day.dayNumber
                ).length;

                return (
                  <tr key={day.dayNumber} className="hover:bg-[#F4EFE4]/55">
                    <td className="py-3 px-5 font-sans font-medium text-[#261E18]">
                      Day {day.dayNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C4F42]">{day.date}</td>
                    <td className="py-3 px-4 text-right text-xs text-[#3C3127]">
                      {day.activityCount}
                    </td>
                    <td
                      className={`py-3 px-4 text-right text-xs ${
                        paceExceeded ? 'text-[#A93B2C] font-semibold' : 'text-[#261E18]'
                      }`}
                    >
                      {formatMinutesToDuration(day.activeMinutes)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right text-xs ${
                        capExceeded ? 'text-[#A93B2C] font-semibold' : 'text-[#261E18]'
                      }`}
                    >
                      {formatCurrency(day.cost, constraints.currency)}
                    </td>
                    <td className="py-3 px-5 text-right font-sans">
                      {dayIssues === 0 ? (
                        <span className="text-xs text-[#2E6A4C] font-medium">
                          Valid
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onJumpToActivity(day.dayNumber)}
                          className="text-xs text-[#A93B2C] hover:underline font-medium cursor-pointer"
                        >
                          {dayIssues} {dayIssues === 1 ? 'issue' : 'issues'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
