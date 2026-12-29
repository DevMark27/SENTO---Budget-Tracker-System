"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCompactPHP, formatPHP } from "@/lib/format";
import type { CategoryBreakdownItem } from "@/types/sento";

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: CategoryBreakdownItem;
  }>;
}

function DonutTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null;
  const item = payload[0].payload;

  return (
    <div className="clay-card rounded-2xl border border-border bg-popover px-3.5 py-2.5 text-xs text-popover-foreground">
      <div className="flex items-center gap-2 font-semibold text-foreground">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span>{item.name}</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4">
        <span className="tabular-nums-currency font-semibold">
          {formatPHP(item.total)}
        </span>
        <span className="text-muted-foreground">{item.percentage}%</span>
      </div>
    </div>
  );
}

export function CategoryDonutChart({
  items,
  totalLabel = "Total Spent",
  emptyTitle = "No category spending yet",
  emptyDescription = "Recorded expenses in this period will appear grouped by category.",
}: CategoryDonutChartProps) {
  const total = React.useMemo(
    () => items.reduce((sum, item) => sum + item.total, 0),
    [items]
  );

  if (items.length === 0 || total === 0) {
    return (
      <EmptyState
        icon={<PieChartIcon className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
        className="py-10"
      />
    );
  }

  const centerAmount =
    total >= 100_000 ? formatCompactPHP(total) : formatPHP(total);

  return (
    <div className="space-y-5">
      <div className="relative mx-auto h-52 w-full max-w-[240px]">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 240, height: 208 }}
        >
          <PieChart>
            <Pie
              data={items}
              dataKey="total"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={3}
              cornerRadius={6}
              strokeWidth={0}
            >
              {items.map((entry) => (
                <Cell key={entry.categoryId} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<DonutTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {totalLabel}
          </span>
          <span
            title={formatPHP(total)}
            className="tabular-nums-currency mt-0.5 max-w-[112px] truncate text-sm font-bold text-foreground sm:text-base"
          >
            {centerAmount}
          </span>
        </div>
      </div>

      {/* Category Breakdown List */}
      <div className="space-y-2.5">
        {items.slice(0, 7).map((item) => (
          <div
            key={item.categoryId}
            className="flex items-center justify-between gap-3 rounded-xl px-2 py-1 text-sm transition-colors hover:bg-secondary/50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate font-medium text-foreground">
                {item.name}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="tabular-nums-currency font-semibold text-foreground">
                {formatPHP(item.total)}
              </span>
              <span className="tabular-nums-currency w-11 text-right text-xs text-muted-foreground">
                {item.percentage}%
              </span>
            </div>
          </div>
        ))}
        {items.length > 7 ? (
          <p className="px-2 pt-1 text-xs text-muted-foreground">
            +{items.length - 7} more categories in Analytics
          </p>
        ) : null}
      </div>
    </div>
  );
}
