"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCompactPHP, formatPHP } from "@/lib/format";
import type { ChartSeriesPoint } from "@/types/sento";

interface SpendingTrendChartProps {
  data: ChartSeriesPoint[];
  height?: number;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ChartSeriesPoint }>;
}

function TrendTooltip({ active, payload }: TrendTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const pt = payload[0].payload;

  return (
    <div className="clay-card rounded-2xl border border-border bg-popover p-3.5 text-xs text-popover-foreground">
      <p className="mb-1.5 font-semibold text-foreground">{pt.fullLabel}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Expenses</span>
          <span className="tabular-nums-currency font-semibold text-expense">
            {formatPHP(pt.expenses)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">Income</span>
          <span className="tabular-nums-currency font-semibold text-income">
            {formatPHP(pt.income)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SpendingTrendChart({
  data,
  height = 260,
}: SpendingTrendChartProps) {
  const hasExpenses = React.useMemo(
    () => data.some((d) => d.expenses > 0),
    [data]
  );

  if (!hasExpenses) {
    return (
      <EmptyState
        icon={<TrendingUp className="h-5 w-5" />}
        title="No spending trend yet"
        description="Record expenses in this date range to visualize how your spending changes over time."
        className="py-10"
      />
    );
  }

  return (
    <div style={{ width: "100%", height }} className="min-w-0">
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 520, height }}
      >
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--chart-grid)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            interval="preserveStartEnd"
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={64}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            tickFormatter={(val: number) => formatCompactPHP(val)}
          />
          <Tooltip content={<TrendTooltip />} />
          <Area
            type="monotone"
            dataKey="expenses"
            name="Expenses"
            stroke="var(--expense)"
            strokeWidth={2}
            fill="var(--expense)"
            fillOpacity={0.14}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
