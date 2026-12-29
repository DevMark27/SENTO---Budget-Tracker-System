"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Flame,
  Percent,
  Receipt,
  Tag,
  Wallet,
} from "lucide-react";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { FinancialChart } from "@/components/charts/financial-chart";
import { SpendingTrendChart } from "@/components/charts/spending-trend-chart";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { useQuickAdd } from "@/components/providers/quick-add-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PeriodStepper } from "@/components/ui/period-stepper";
import { addDaysToDateString, formatDateString, formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AnalyticsPeriod,
  AnalyticsReportDTO,
  DateFormatOption,
  WeekStart,
} from "@/types/sento";

interface AnalyticsViewProps {
  report: AnalyticsReportDTO;
  dateFormat: DateFormatOption;
  weekStartsOn: WeekStart;
  selectedDate: string;
  selectedMonth: string; // YYYY-MM
}

const PERIOD_TABS: ReadonlyArray<{ value: AnalyticsPeriod; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "custom", label: "Custom Range" },
];

function shiftMonthString(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}`;
}

export function AnalyticsView({
  report,
  dateFormat,
  weekStartsOn,
  selectedDate,
  selectedMonth,
}: AnalyticsViewProps) {
  const router = useRouter();
  const { openEditTransaction } = useQuickAdd();

  const [customRange, setCustomRange] = React.useState({
    sourceKey: `${report.startDate}|${report.endDate}`,
    start: report.startDate,
    end: report.endDate,
  });

  const currentSourceKey = `${report.startDate}|${report.endDate}`;
  const customStart =
    customRange.sourceKey === currentSourceKey
      ? customRange.start
      : report.startDate;
  const customEnd =
    customRange.sourceKey === currentSourceKey
      ? customRange.end
      : report.endDate;

  const setCustomStart = (value: string) =>
    setCustomRange({
      sourceKey: currentSourceKey,
      start: value,
      end: customEnd,
    });
  const setCustomEnd = (value: string) =>
    setCustomRange({
      sourceKey: currentSourceKey,
      start: customStart,
      end: value,
    });

  const largestDailyExpense = report.largestExpense;
  const hasMoreTransactions =
    report.transactionCount > report.transactions.length;

  const navigate = (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    router.push(`/analytics?${qs}`);
  };

  const handleSelectPeriod = (period: AnalyticsPeriod) => {
    if (period === "daily" || period === "weekly") {
      navigate({ period, date: selectedDate });
    } else if (period === "monthly") {
      navigate({ period, month: selectedMonth });
    } else {
      navigate({ period: "custom", startDate: customStart, endDate: customEnd });
    }
  };

  const handleStep = (direction: -1 | 1) => {
    if (report.period === "daily") {
      navigate({
        period: "daily",
        date: addDaysToDateString(selectedDate, direction),
      });
    } else if (report.period === "weekly") {
      navigate({
        period: "weekly",
        date: addDaysToDateString(selectedDate, direction * 7),
      });
    } else if (report.period === "monthly") {
      navigate({
        period: "monthly",
        month: shiftMonthString(selectedMonth, direction),
      });
    }
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    navigate({
      period: "custom",
      startDate: customStart,
      endDate: customEnd,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Financial Analytics
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Analyzing{" "}
            <span className="font-semibold text-foreground">
              {report.periodLabel}
            </span>
            {report.period === "weekly" ? (
              <span>
                {" "}
                · Week starts{" "}
                {weekStartsOn === "MONDAY" ? "Monday" : "Sunday"}
              </span>
            ) : null}
          </p>
        </div>

        {/* Clay Segmented Period Tabs */}
        <div
          role="tablist"
          aria-label="Analytics period"
          className="clay-inset inline-flex flex-wrap items-center rounded-2xl border border-border/80 bg-secondary/70 p-1"
        >
          {PERIOD_TABS.map((tab) => {
            const active = report.period === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPeriod(tab.value)}
                className={cn(
                  "rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "clay-btn-primary bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Navigation Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-4">
          {report.period === "custom" ? (
            <form
              onSubmit={handleApplyCustom}
              className="flex w-full flex-wrap items-center gap-2.5"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Custom Range:
              </span>
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="min-w-[135px] flex-1 sm:w-44 sm:flex-none"
                aria-label="Custom start date"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="min-w-[135px] flex-1 sm:w-44 sm:flex-none"
                aria-label="Custom end date"
              />
              <Button type="submit" size="sm">
                Apply Range
              </Button>
            </form>
          ) : (
            <>
              <PeriodStepper
                label={report.periodLabel}
                onPrevious={() => handleStep(-1)}
                onNext={() => handleStep(1)}
              />

              <div className="flex items-center gap-2">
                {report.period === "monthly" ? (
                  <Input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => {
                      if (e.target.value) {
                        navigate({ period: "monthly", month: e.target.value });
                      }
                    }}
                    className="w-44"
                    aria-label="Select month"
                  />
                ) : (
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        navigate({
                          period: report.period,
                          date: e.target.value,
                        });
                      }
                    }}
                    className="w-44"
                    aria-label="Select reference date"
                  />
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Primary KPI Summary Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        <SummaryCard
          title={
            report.period === "daily"
              ? "Income Today"
              : report.period === "weekly"
                ? "Weekly Income"
                : report.period === "monthly"
                  ? "Monthly Income"
                  : "Period Income"
          }
          amount={report.totalIncome}
          previousPeriodLabel={report.previousPeriodLabel}
          comparison={report.incomeComparison}
          positiveIsGood={true}
          tone="income"
          icon={<ArrowUpRight className="h-4.5 w-4.5" />}
          href="/income"
          actionLabel="View income"
        />

        <SummaryCard
          title={
            report.period === "daily"
              ? "Expenses Today"
              : report.period === "weekly"
                ? "Weekly Expenses"
                : report.period === "monthly"
                  ? "Monthly Expenses"
                  : "Period Expenses"
          }
          amount={report.totalExpenses}
          previousPeriodLabel={report.previousPeriodLabel}
          comparison={report.expenseComparison}
          positiveIsGood={false}
          tone="expense"
          icon={<ArrowDownRight className="h-4.5 w-4.5" />}
          href="/expenses"
          actionLabel="View expenses"
        />

        <SummaryCard
          title={
            report.period === "daily"
              ? "Daily Net Balance"
              : report.period === "weekly"
                ? "Weekly Net Balance"
                : report.period === "monthly"
                  ? "Monthly Net Balance"
                  : "Period Net Balance"
          }
          amount={report.netBalance}
          signed={true}
          previousPeriodLabel={report.previousPeriodLabel}
          comparison={report.netComparison}
          positiveIsGood={true}
          tone="neutral"
          icon={<Wallet className="h-4.5 w-4.5" />}
          href="/transactions"
          actionLabel="History"
        />
      </div>

      {/* Period Insights Strip */}
      <div className="grid gap-5 sm:grid-cols-3">
        <Card className="clay-metallic-emerald-soft">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {report.period === "daily"
                  ? "Largest Expense Today"
                  : "Highest-Spending Day"}
              </p>
              {report.period === "daily" ? (
                largestDailyExpense ? (
                  <>
                    <p className="tabular-nums-currency mt-2 text-lg font-bold text-expense">
                      {formatPHP(largestDailyExpense.amount)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {largestDailyExpense.description} ·{" "}
                      {largestDailyExpense.categoryName}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">
                    No expenses recorded
                  </p>
                )
              ) : report.highestSpendingDay ? (
                <>
                  <p className="tabular-nums-currency mt-2 text-lg font-bold text-expense">
                    {formatPHP(report.highestSpendingDay.amount)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {report.highestSpendingDay.label}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  No expenses recorded
                </p>
              )}
            </div>
            <div className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-expense-soft text-expense">
              {report.period === "daily" ? (
                <Receipt className="h-4.5 w-4.5" />
              ) : (
                <Flame className="h-4.5 w-4.5" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="clay-metallic-emerald-soft">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Highest-Spending Category
              </p>
              {report.highestSpendingCategory ? (
                <>
                  <p className="mt-2 truncate text-lg font-bold text-foreground">
                    {report.highestSpendingCategory.name}
                  </p>
                  <p className="tabular-nums-currency mt-0.5 text-xs text-muted-foreground">
                    {formatPHP(report.highestSpendingCategory.total)} (
                    {report.highestSpendingCategory.percentage}% of expenses)
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  No expenses recorded
                </p>
              )}
            </div>
            <div className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
              <Tag className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card className="clay-metallic-emerald-soft">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {report.period === "daily"
                  ? "Expense Ratio & Activity"
                  : "Expense Ratio & Daily Avg"}
              </p>
              <p className="tabular-nums-currency mt-2 text-lg font-bold text-foreground">
                {report.expenseRatio !== null
                  ? `${report.expenseRatio}%`
                  : "N/A"}
              </p>
              <p className="tabular-nums-currency mt-0.5 text-xs text-muted-foreground">
                {report.period === "daily"
                  ? `${report.transactionCount} transaction${
                      report.transactionCount === 1 ? "" : "s"
                    } today`
                  : `Avg spend: ${formatPHP(report.averageDailyExpense)} / day`}
              </p>
            </div>
            <div className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-income-soft text-income">
              <Percent className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle>
              {report.period === "daily"
                ? "7-Day Cash Flow Context"
                : report.period === "weekly"
                  ? "Daily Income vs. Expenses (This Week)"
                  : "Income vs. Expenses Breakdown"}
            </CardTitle>
            <CardDescription>
              {report.period === "daily"
                ? `Trailing 7 days ending ${report.periodLabel}`
                : report.periodLabel}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FinancialChart data={report.chartSeries} height={300} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Expense Categories</CardTitle>
            <CardDescription>Share of spending in this period</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDonutChart items={report.categoryBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* Spending Trend Chart */}
      {report.period !== "daily" ? (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Spending Trend</CardTitle>
            <CardDescription>
              How your expenses moved across {report.periodLabel}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SpendingTrendChart data={report.chartSeries} height={240} />
          </CardContent>
        </Card>
      ) : null}

      {/* Period Transactions History */}
      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              Transactions in Period ({report.transactionCount.toLocaleString("en-PH")})
            </CardTitle>
            <CardDescription className="mt-1">
              {hasMoreTransactions
                ? `Showing latest ${report.transactions.length} of ${report.transactionCount.toLocaleString("en-PH")} entries · Click any row to edit`
                : "Click any entry to inspect or edit it"}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{report.periodLabel}</Badge>
            {hasMoreTransactions ? (
              <Button asChild variant="outline" size="sm">
                <Link
                  href={`/transactions?startDate=${report.startDate}&endDate=${report.endDate}`}
                >
                  View All in Ledger
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {report.transactions.length === 0 ? (
            <EmptyState
              title="No transactions in this period"
              description="There are no recorded income or expense entries for the selected timeframe."
            />
          ) : (
            <div className="space-y-2">
              {report.transactions.map((tx) => {
                const isExp = tx.type === "EXPENSE";
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => openEditTransaction(tx)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-transparent px-3 py-3 text-left transition-all hover:border-border/80 hover:bg-secondary/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${tx.categoryColor}1C`,
                          color: tx.categoryColor,
                        }}
                      >
                        <CategoryIcon name={tx.categoryIcon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {tx.description}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {tx.categoryName} ·{" "}
                          {formatDateString(tx.date, dateFormat)}
                          {tx.account ? ` · ${tx.account}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <Badge
                        variant={isExp ? "expense" : "income"}
                        className="hidden sm:inline-flex"
                      >
                        {isExp ? "Expense" : "Income"}
                      </Badge>
                      <span
                        className={cn(
                          "tabular-nums-currency text-sm font-bold whitespace-nowrap",
                          isExp ? "text-expense" : "text-income"
                        )}
                      >
                        {isExp ? "-" : "+"}
                        {formatPHP(tx.amount)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
