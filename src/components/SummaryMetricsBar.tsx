import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Wrench,
} from 'lucide-react';
import { ConstraintAuditReport, Itinerary, TripConstraints } from '../types/travel';
import { formatCurrency, formatMinutesToDuration } from '../lib/constraints';
import { CostBreakdownChart } from './CostBreakdownChart';

interface SummaryMetricsBarProps {
  itinerary: Itinerary;
  constraints: TripConstraints;
  audit: ConstraintAuditReport;
  onOpenAudit: () => void;
  onRepairWithAI: () => void;
  onUpdateEstimates: (updates: {
    flightCostEstimate?: number;
    hotelCostEstimate?: number;
  }) => void;
  isRepairing: boolean;
}

export const SummaryMetricsBar: React.FC<SummaryMetricsBarProps> = ({
  itinerary,
  constraints,
  audit,
  onOpenAudit,
  onRepairWithAI,
  onUpdateEstimates,
  isRepairing,
}) => {
  const [showChart, setShowChart] = useState(true);
  const totalStops = itinerary.days.reduce((sum, d) => sum + d.activities.length, 0);
  const avgActiveMin =
    audit.dailyTotals.length > 0
      ? Math.round(
          audit.dailyTotals.reduce((s, d) => s + d.activeMinutes, 0) /
            audit.dailyTotals.length
        )
      : 0;

  const budgetRatio =
    constraints.budget > 0
      ? Math.min(100, Math.round((audit.totalSpend / constraints.budget) * 100))
      : 100;
  const overBudget = audit.budgetRemaining < 0;

  return (
    <div>
      <div className="bg-[#FCF9F2] border-b border-[#D8CEBC] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2D9C7]">
        {/* Metric 1: Budget Utilization */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between text-xs text-[#635648]">
            <span>Itinerary Spend</span>
            <button
              type="button"
              onClick={() => setShowChart((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[#234B6E] hover:underline font-medium whitespace-nowrap cursor-pointer"
            >
              {showChart ? 'Hide chart' : 'Cost chart'}
              {showChart ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-xl font-semibold text-[#261E18]">
              {formatCurrency(audit.totalSpend, constraints.currency)}
            </span>
            <span className="text-xs text-[#7A6C5C]">
              / {formatCurrency(constraints.budget, constraints.currency)}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#E8DFCE] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                overBudget
                  ? 'bg-[#A93B2C]'
                  : budgetRatio > 90
                    ? 'bg-[#C17D2A]'
                    : 'bg-[#234B6E]'
              }`}
              style={{ width: `${budgetRatio}%` }}
            />
          </div>
          <div
            className={`mt-1 text-[11px] font-medium ${
              overBudget ? 'text-[#A93B2C]' : 'text-[#2E6A4C]'
            }`}
          >
            {overBudget
              ? `Over by ${formatCurrency(Math.abs(audit.budgetRemaining), constraints.currency)}`
              : `${formatCurrency(audit.budgetRemaining, constraints.currency)} remaining`}
          </div>
        </div>

        {/* Metric 2: Schedule Density */}
        <div className="px-5 py-4">
          <div className="text-xs text-[#635648]">Schedule Scope</div>
          <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-semibold text-[#261E18]">
              {itinerary.days.length} {itinerary.days.length === 1 ? 'day' : 'days'}
            </span>
            <span className="text-xs text-[#7A6C5C]">· {totalStops} stops</span>
          </div>
          <div className="mt-2 text-xs text-[#635648] font-mono tabular-nums">
            Avg {formatMinutesToDuration(avgActiveMin)} active / day · {constraints.travelers}{' '}
            {constraints.travelers === 1 ? 'traveler' : 'travelers'}
          </div>
        </div>

        {/* Metric 3: Constraint Satisfaction */}
        <div className="px-5 py-4">
          <div className="flex items-center justify-between text-xs text-[#635648]">
            <span>Constraint Evaluation</span>
            <button
              type="button"
              onClick={onOpenAudit}
              className="text-[#234B6E] hover:underline font-medium whitespace-nowrap cursor-pointer"
            >
              Inspect
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            {audit.allPassed ? (
              <CheckCircle2 className="w-5 h-5 text-[#2E6A4C] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#A93B2C] shrink-0" />
            )}
            <span className="text-xl font-semibold font-mono tabular-nums text-[#261E18]">
              {audit.passedCount} / {audit.activeRuleCount}
            </span>
            <span
              className={`text-xs font-medium ${
                audit.allPassed ? 'text-[#2E6A4C]' : 'text-[#A93B2C]'
              }`}
            >
              {audit.allPassed
                ? 'All checks passed'
                : `${audit.violations.length} ${
                    audit.violations.length === 1 ? 'issue' : 'issues'
                  }`}
            </span>
          </div>
          {!audit.allPassed ? (
            <div className="mt-2">
              <button
                type="button"
                onClick={onRepairWithAI}
                disabled={isRepairing}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#234B6E] hover:text-[#1B3A56] disabled:text-[#A49684] whitespace-nowrap cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                {isRepairing ? 'Repairing schedule...' : 'Auto-fix violations with AI'}
              </button>
            </div>
          ) : (
            <div className="mt-2 text-xs text-[#635648]">
              Budget, times, gaps & venue hours verified
            </div>
          )}
        </div>

        {/* Metric 4: Calendar Export Readiness */}
        <div className="px-5 py-4">
          <div className="text-xs text-[#635648]">Calendar Format</div>
          <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xl font-semibold text-[#261E18]">
              {totalStops} events
            </span>
            <span className="text-xs text-[#7A6C5C]">RFC 5545 .ics</span>
          </div>
          <div className="mt-2 text-xs text-[#635648] font-mono truncate">
            TZ: {constraints.timezone}
          </div>
        </div>
      </div>

      {showChart && (
        <CostBreakdownChart
          itinerary={itinerary}
          constraints={constraints}
          onUpdateEstimates={onUpdateEstimates}
          variant="summary"
        />
      )}
    </div>
  );
};
