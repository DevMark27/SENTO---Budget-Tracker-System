"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCompactPHP, formatPHP } from "@/lib/format";
import type { ChartSeriesPoint } from "@/types/sento";

interface FinancialChartProps {
  data: ChartSeriesPoint[];
  height?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: ChartSeriesPoint;
  }>;
}

function FinancialChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="clay-card rounded-2xl border border-border bg-popover p-3.5 text-xs text-popover-foreground">
      <p className="mb-2 font-semibold text-foreground">{point.fullLabel}</p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-income" />
            Income
          </span>
          <span className="tabular-nums-currency font-semibold text-income">
            {formatPHP(point.income)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-expense" />
            Expenses
          </span>
          <span className="tabular-nums-currency font-semibold text-expense">
            {formatPHP(point.expenses)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-border pt-1.5">
          <span className="text-muted-foreground">Net</span>
          <span className="tabular-nums-currency font-semibold text-foreground">
            {point.net >= 0 ? "+" : "-"}
            {formatPHP(Math.abs(point.net))}
          </span>
        </div>
      </div>
    </div>
  );
}

export function FinancialChart({
  data,
  height = 300,
  emptyTitle = "No financial activity to chart yet",
  emptyDescription = "Add income or expense entries to compare cash flow across this period.",
}: FinancialChartProps) {
  const hasAnyValues = React.useMemo(
    () => data.some((d) => d.income > 0 || d.expenses > 0),
    [data]
  );

  if (!hasAnyValues) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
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
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
          barGap={6}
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
            tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={64}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
            tickFormatter={(val: number) => formatCompactPHP(val)}
          />
          <Tooltip
            content={<FinancialChartTooltip />}
            cursor={{ fill: "var(--secondary)", opacity: 0.55 }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span className="text-xs font-medium text-muted-foreground">
                {value}
              </span>
            )}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="var(--income)"
            radius={[8, 8, 2, 2]}
            maxBarSize={28}
          />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="var(--expense)"
            radius={[8, 8, 2, 2]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
