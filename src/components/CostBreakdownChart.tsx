import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Itinerary, TripConstraints } from '../types/travel';
import { convertCurrencyAmount, formatCurrency } from '../lib/constraints';
import { CURRENCY_SYMBOLS } from '../data/presets';

interface CostBreakdownChartProps {
  itinerary: Itinerary;
  constraints: TripConstraints;
  onUpdateEstimates?: (updates: {
    flightCostEstimate?: number;
    hotelCostEstimate?: number;
  }) => void;
  variant?: 'summary' | 'export';
}

interface BreakdownSlice {
  key: 'flights' | 'hotels' | 'food' | 'activities';
  name: string;
  value: number;
  color: string;
  sourceLabel: string;
}

const SLICE_COLORS = {
  flights: '#234B6E',
  hotels: '#2E6A4C',
  food: '#C17D2A',
  activities: '#A93B2C',
} as const;

export const CostBreakdownChart: React.FC<CostBreakdownChartProps> = ({
  itinerary,
  constraints,
  onUpdateEstimates,
  variant = 'summary',
}) => {
  const [chartType, setChartType] = useState<'donut' | 'bar'>('donut');

  const { slices, grandTotal } = useMemo(() => {
    let foodTotal = 0;
    let activitiesTotal = 0;

    for (const day of itinerary.days) {
      for (const act of day.activities) {
        const cost = Math.max(0, Number(act.estimatedCost) || 0);
        if (act.category === 'dining') {
          foodTotal += cost;
        } else {
          activitiesTotal += cost;
        }
      }
    }

    const flightsTotal = Math.max(0, Number(constraints.flightCostEstimate) || 0);
    const hotelsTotal = Math.max(0, Number(constraints.hotelCostEstimate) || 0);

    const items: BreakdownSlice[] = [
      {
        key: 'flights',
        name: 'Flights',
        value: flightsTotal,
        color: SLICE_COLORS.flights,
        sourceLabel: 'Est. round-trip',
      },
      {
        key: 'hotels',
        name: 'Hotels',
        value: hotelsTotal,
        color: SLICE_COLORS.hotels,
        sourceLabel: 'Est. stay',
      },
      {
        key: 'food',
        name: 'Food',
        value: foodTotal,
        color: SLICE_COLORS.food,
        sourceLabel: 'From itinerary',
      },
      {
        key: 'activities',
        name: 'Activities',
        value: activitiesTotal,
        color: SLICE_COLORS.activities,
        sourceLabel: 'From itinerary',
      },
    ];

    const sum = items.reduce((acc, item) => acc + item.value, 0);
    return { slices: items, grandTotal: sum };
  }, [
    itinerary,
    constraints.flightCostEstimate,
    constraints.hotelCostEstimate,
  ]);

  const symbol = CURRENCY_SYMBOLS[constraints.currency];
  const stepSize =
    constraints.currency === 'INR' || constraints.currency === 'JPY' ? 1000 : 50;

  const wrapperClass =
    variant === 'summary'
      ? 'bg-[#FAF6EC] border-b border-[#D8CEBC] px-5 py-4'
      : 'bg-[#FCF9F2] border border-[#D8CEBC] rounded-lg p-5 shadow-[0_1px_2px_rgba(38,30,24,0.04)]';

  return (
    <section className={wrapperClass} aria-label="Trip cost breakdown">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#261E18]">
            Total Trip Spending Distribution
          </h2>
          <p className="text-xs text-[#635648] mt-0.5 font-mono tabular-nums">
            All-in estimate: {formatCurrency(grandTotal, constraints.currency)}
            {constraints.currency !== 'INR' && (
              <>
                {' '}
                · ≈{' '}
                {formatCurrency(
                  convertCurrencyAmount(grandTotal, constraints.currency, 'INR'),
                  'INR'
                )}
              </>
            )}{' '}
            ({constraints.travelers}{' '}
            {constraints.travelers === 1 ? 'traveler' : 'travelers'})
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAE1D0] rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setChartType('donut')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              chartType === 'donut'
                ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                : 'text-[#635648] hover:text-[#261E18]'
            }`}
          >
            Donut
          </button>
          <button
            type="button"
            onClick={() => setChartType('bar')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              chartType === 'bar'
                ? 'bg-[#FCF9F2] text-[#261E18] shadow-xs'
                : 'text-[#635648] hover:text-[#261E18]'
            }`}
          >
            Bar
          </button>
        </div>
      </div>

      {/* Chart + Structured Legend Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Recharts Visualization */}
        <div className="md:col-span-5 h-48 w-full min-w-0">
          {grandTotal === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[#7A6C5C] border border-dashed border-[#D2C6B1] rounded-md">
              Add costs or flight/hotel estimates to visualize spending.
            </div>
          ) : chartType === 'donut' ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices.filter((s) => s.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                  stroke="#FCF9F2"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {slices
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [
                    formatCurrency(Number(value) || 0, constraints.currency),
                    'Estimated',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FCF9F2',
                    borderColor: '#D8CEBC',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#261E18',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={slices}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCurrency(Number(v), constraints.currency)}
                  tick={{ fontSize: 11, fill: '#635648' }}
                  axisLine={{ stroke: '#D8CEBC' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={72}
                  tick={{ fontSize: 12, fill: '#261E18' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatCurrency(Number(value) || 0, constraints.currency),
                    'Estimated',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FCF9F2',
                    borderColor: '#D8CEBC',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#261E18',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                />
                <Bar
                  dataKey="value"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                  isAnimationActive={false}
                >
                  {slices.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Tabular Breakdown + Editable Flight/Hotel Inputs */}
        <div className="md:col-span-7 divide-y divide-[#E4DCCB]">
          {slices.map((slice) => {
            const pct =
              grandTotal > 0 ? Math.round((slice.value / grandTotal) * 100) : 0;
            const isEditable =
              Boolean(onUpdateEstimates) &&
              (slice.key === 'flights' || slice.key === 'hotels');

            return (
              <div
                key={slice.key}
                className="py-2.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#261E18]">
                      {slice.name}
                    </div>
                    <div className="text-[11px] text-[#635648]">
                      {slice.sourceLabel}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                  {isEditable ? (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-[#7A6C5C]">{symbol}</span>
                      <input
                        type="number"
                        min={0}
                        step={stepSize}
                        aria-label={`${slice.name} total estimate`}
                        value={slice.value}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          if (slice.key === 'flights') {
                            onUpdateEstimates?.({ flightCostEstimate: val });
                          } else if (slice.key === 'hotels') {
                            onUpdateEstimates?.({ hotelCostEstimate: val });
                          }
                        }}
                        className="w-24 px-2 py-1 text-right text-xs font-medium text-[#261E18] bg-[#FCF9F2] border border-[#D2C6B1] rounded focus:outline-none focus:border-[#234B6E]"
                      />
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-[#261E18]">
                      {formatCurrency(slice.value, constraints.currency)}
                    </span>
                  )}

                  <span className="w-10 text-right text-xs text-[#635648]">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
