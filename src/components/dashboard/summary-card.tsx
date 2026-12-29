import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatPHP, formatSignedPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PeriodComparisonDTO } from "@/types/sento";

interface SummaryCardProps {
  title: string;
  amount: number;
  signed?: boolean;
  /** Optional short helper note (e.g. All-time net balance) */
  subtitle?: string;
  previousPeriodLabel?: string;
  comparison?: PeriodComparisonDTO;
  /** Whether an increase is favorable (income/net = true, expenses = false) */
  positiveIsGood?: boolean;
  tone?: "income" | "expense" | "neutral";
  icon: React.ReactNode;
  /** Optional navigation destination making the entire info card clickable */
  href?: string;
  actionLabel?: string;
}

export function SummaryCard({
  title,
  amount,
  signed = false,
  subtitle,
  previousPeriodLabel,
  comparison,
  positiveIsGood = true,
  tone = "neutral",
  icon,
  href,
  actionLabel,
}: SummaryCardProps) {
  const formattedAmount = signed ? formatSignedPHP(amount) : formatPHP(amount);

  const iconAccent =
    tone === "expense"
      ? "text-rose-100 border-rose-200/35 bg-rose-500/20"
      : tone === "income"
        ? "text-emerald-50 border-emerald-200/35 bg-emerald-300/15"
        : "text-white";

  let deltaBadge: React.ReactNode = null;
  if (
    comparison &&
    comparison.hasPreviousData &&
    comparison.percentChange !== null
  ) {
    const pct = comparison.percentChange;
    const isUp = pct > 0;
    const isDown = pct < 0;
    const isGood = isUp ? positiveIsGood : isDown ? !positiveIsGood : true;

    deltaBadge = (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums-currency backdrop-blur-xs",
          pct === 0
            ? "border-white/25 bg-white/12 text-emerald-50"
            : isGood
              ? "border-emerald-200/40 bg-white/18 text-white"
              : "border-rose-300/40 bg-rose-950/45 text-rose-100"
        )}
      >
        {isUp ? (
          <TrendingUp className="h-3 w-3" />
        ) : isDown ? (
          <TrendingDown className="h-3 w-3" />
        ) : (
          <Minus className="h-3 w-3" />
        )}
        {pct > 0 ? `+${pct}%` : `${pct}%`}
      </span>
    );
  }

  const cardInner = (
    <Card
      className={cn(
        "clay-metallic-emerald flex h-full flex-col justify-between",
        href && "group cursor-pointer"
      )}
    >
      <CardContent className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
        {/* Top Row: Simple Title & Frosted Metallic Icon */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-emerald-50/95">{title}</p>
          <div
            className={cn(
              "metallic-icon-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-150",
              href && "group-hover:scale-105",
              iconAccent
            )}
          >
            {icon}
          </div>
        </div>

        {/* Center Hero Value */}
        <div>
          <p className="tabular-nums-currency text-2xl font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)] sm:text-3xl">
            {formattedAmount}
          </p>
          {subtitle ? (
            <p className="tabular-nums-currency mt-1 text-xs text-emerald-100/80">
              {subtitle}
            </p>
          ) : null}
        </div>

        {/* Bottom Row: Concise Trend (only when available) + Direct Nav Cue */}
        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex min-w-0 items-center gap-1.5 text-emerald-100/80">
            {deltaBadge ? (
              <>
                {deltaBadge}
                {previousPeriodLabel ? (
                  <span className="truncate">vs {previousPeriodLabel}</span>
                ) : null}
              </>
            ) : (
              <span className="text-emerald-100/65">Current period</span>
            )}
          </div>

          {href && actionLabel ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-white/90 transition-colors group-hover:text-white">
              <span>{actionLabel}</span>
              <ChevronRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {cardInner}
      </Link>
    );
  }

  return cardInner;
}
