"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Info,
  Percent,
  Plus,
  Scale,
  Wallet,
} from "lucide-react";
import { CategoryDonutChart } from "@/components/charts/category-donut-chart";
import { FinancialChart } from "@/components/charts/financial-chart";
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
import { formatDateString, formatPHP, formatSignedPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  DashboardDataDTO,
  DashboardPeriod,
  DateFormatOption,
} from "@/types/sento";

interface DashboardViewProps {
  data: DashboardDataDTO;
  dateFormat: DateFormatOption;
}

const PERIOD_TABS: ReadonlyArray<{ value: DashboardPeriod; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function DashboardView({ data, dateFormat }: DashboardViewProps) {
  const router = useRouter();
  const { openAddExpense, openAddIncome, openEditTransaction } = useQuickAdd();

  const handleSelectPeriod = (period: DashboardPeriod) => {
    router.push(`/dashboard?period=${period}`);
  };

  const statusTone =
    data.status === "positive"
      ? {
          container: "border-l-4 border-l-income",
          iconWrap: "bg-income-soft text-income border border-income-border/70",
          badgeVariant: "income" as const,
          badgeLabel: "Surplus",
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      : data.status === "negative"
        ? {
            container: "border-l-4 border-l-expense",
            iconWrap:
              "bg-expense-soft text-expense border border-expense-border/70",
            badgeVariant: "expense" as const,
            badgeLabel: "Overspending",
            icon: <AlertTriangle className="h-5 w-5" />,
          }
        : data.status === "balanced"
          ? {
              container: "border-l-4 border-l-border",
              iconWrap: "bg-secondary text-foreground border border-border",
              badgeVariant: "secondary" as const,
              badgeLabel: "Break-even",
              icon: <Scale className="h-5 w-5" />,
            }
          : {
              container: "",
              iconWrap:
                "bg-secondary text-muted-foreground border border-border",
              badgeVariant: "neutral" as const,
              badgeLabel: "No Records",
              icon: <Info className="h-5 w-5" />,
            };

  const cappedRatioWidth =
    data.expenseRatio === null
      ? 0
      : Math.min(Math.max(data.expenseRatio, 0), 100);

  return (
    <div className="space-y-6">
      {/* Page Header: Period Selector & Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Financial Overview
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Reporting period:{" "}
            <span className="font-semibold text-foreground">
              {data.periodLabel}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Clay Segmented Period Switcher */}
          <div
            role="tablist"
            aria-label="Dashboard reporting period"
            className="clay-inset inline-flex items-center rounded-2xl border border-border/80 bg-secondary/70 p-1"
          >
            {PERIOD_TABS.map((tab) => {
              const active = data.period === tab.value;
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

          <Button
            type="button"
            variant="expense"
            size="sm"
            onClick={openAddExpense}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={openAddIncome}
          >
            <Plus className="h-4 w-4" />
            Add Income
          </Button>
        </div>
      </div>

      {/* A. Three Primary Financial Summary Cards — Clean, Scannable & Navigable */}
      <div className="grid gap-5 md:grid-cols-3">
        <SummaryCard
          title="Total Income"
          amount={data.totalIncome}
          previousPeriodLabel={data.previousPeriodLabel}
          comparison={data.incomeComparison}
          positiveIsGood={true}
          tone="income"
          icon={<ArrowUpRight className="h-4.5 w-4.5" />}
          href="/income"
          actionLabel="View income"
        />

        <SummaryCard
          title="Total Expenses"
          amount={data.totalExpenses}
          previousPeriodLabel={data.previousPeriodLabel}
          comparison={data.expenseComparison}
          positiveIsGood={false}
          tone="expense"
          icon={<ArrowDownRight className="h-4.5 w-4.5" />}
          href="/expenses"
          actionLabel="View expenses"
        />

        <SummaryCard
          title="Remaining Balance"
          amount={data.periodNetBalance}
          signed={true}
          subtitle={`All-time net: ${formatSignedPHP(data.allTimeNetBalance)}`}
          previousPeriodLabel={data.previousPeriodLabel}
          comparison={data.netComparison}
          positiveIsGood={true}
          tone="neutral"
          icon={<Wallet className="h-4.5 w-4.5" />}
          href={`/analytics?period=${data.period}`}
          actionLabel="Analytics"
        />
      </div>

      {/* B. Financial Status & C. Expense Ratio — Minimal, Easy-to-Scan Insights */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          className={cn(
            "clay-metallic-emerald-soft lg:col-span-2",
            statusTone.container
          )}
        >
          <CardContent className="flex h-full flex-col justify-center gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-3.5">
              <div
                className={cn(
                  "clay-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
                  statusTone.iconWrap
                )}
              >
                {statusTone.icon}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground sm:text-base">
                    {data.statusMessage}
                  </p>
                  <Badge variant={statusTone.badgeVariant}>
                    {statusTone.badgeLabel}
                  </Badge>
                </div>
                {data.status === "neutral" ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Add an income or expense entry to see your balance summary.
                  </p>
                ) : null}
              </div>
            </div>

            {data.status !== "neutral" ? (
              <div className="shrink-0 sm:text-right">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Net difference
                </p>
                <p
                  className={cn(
                    "tabular-nums-currency text-xl font-bold",
                    data.periodNetBalance > 0
                      ? "text-income"
                      : data.periodNetBalance < 0
                        ? "text-expense"
                        : "text-foreground"
                  )}
                >
                  {formatSignedPHP(data.periodNetBalance)}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Expense Ratio Card — Clickable to Budgets */}
        <Link
          href="/budgets"
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Card className="clay-metallic-emerald-soft clay-card-interactive h-full">
            <CardContent className="flex h-full flex-col justify-between gap-3 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  Expense Ratio
                </p>
                <span className="clay-pill flex h-8 w-8 items-center justify-center rounded-xl bg-card text-primary">
                  <Percent className="h-3.5 w-3.5" />
                </span>
              </div>

              {data.expenseRatio === null ? (
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xl font-bold text-muted-foreground">—</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Add income to calculate
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                    Budgets
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        "tabular-nums-currency text-2xl font-bold",
                        data.expenseRatio > 100
                          ? "text-expense"
                          : data.expenseRatio >= 75
                            ? "text-warning"
                            : "text-income"
                      )}
                    >
                      {data.expenseRatio}%
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary">
                      Budgets
                      <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                  <div className="clay-inset h-2.5 w-full overflow-hidden rounded-full bg-secondary p-0.5">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        data.expenseRatio > 100
                          ? "bg-expense"
                          : data.expenseRatio >= 75
                            ? "bg-warning"
                            : "bg-income"
                      )}
                      style={{ width: `${cappedRatioWidth}%` }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* D. Income vs. Expense Chart & E. Spending by Category */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>Income vs. Expenses</CardTitle>
              <CardDescription className="mt-1">
                {data.period === "daily"
                  ? "Daily cash flow over the past 7 days"
                  : data.period === "weekly"
                    ? "Day-by-day comparison across the current week"
                    : "Monthly comparison over the past 6 months"}
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/analytics?period=${data.period}`}>
                Full Analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <FinancialChart data={data.chartSeries} height={300} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>{data.periodLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDonutChart items={data.categoryBreakdown} />
          </CardContent>
        </Card>
      </div>

      {/* F. Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription className="mt-1">
              Latest recorded income and expense entries · Click any row to edit
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/transactions">
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.recentTransactions.length === 0 ? (
            <EmptyState
              title="No transactions recorded yet"
              description="Add your first expense or income entry to start seeing activity here."
              action={
                <>
                  <Button
                    type="button"
                    variant="expense"
                    size="sm"
                    onClick={openAddExpense}
                  >
                    <Plus className="h-4 w-4" />
                    Add Expense
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={openAddIncome}
                  >
                    <Plus className="h-4 w-4" />
                    Add Income
                  </Button>
                </>
              }
            />
          ) : (
            <div className="space-y-2">
              {data.recentTransactions.map((tx) => {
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
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{tx.categoryName}</span>
                          <span>·</span>
                          <span>{formatDateString(tx.date, dateFormat)}</span>
                          {tx.account ? (
                            <>
                              <span>·</span>
                              <span>{tx.account}</span>
                            </>
                          ) : null}
                        </div>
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
