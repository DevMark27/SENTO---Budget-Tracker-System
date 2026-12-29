"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { deleteTransactionAction } from "@/app/actions/transactions";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { PAYMENT_ACCOUNTS } from "@/lib/constants";
import { formatDateString, formatPHP, formatSignedPHP } from "@/lib/format";
import type { TransactionSortOption } from "@/lib/services/transactions";
import { cn } from "@/lib/utils";
import type {
  CategoryDTO,
  DateFormatOption,
  TransactionDTO,
} from "@/types/sento";

interface TransactionLedgerProps {
  mode: "ALL" | "EXPENSE" | "INCOME";
  items: TransactionDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    count: number;
  };
  categories: CategoryDTO[];
  dateFormat: DateFormatOption;
  filters: {
    type?: string;
    categoryId?: string;
    account?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    sortBy: TransactionSortOption;
  };
}

export function TransactionLedger({
  mode,
  items,
  totalCount,
  page,
  pageSize,
  totalPages,
  summary,
  categories,
  dateFormat,
  filters,
}: TransactionLedgerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentSearchParams = useSearchParams();

  const [searchValue, setSearchValue] = React.useState(filters.search ?? "");
  const debounceRef = React.useRef<number | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [formDefaultType, setFormDefaultType] = React.useState<
    "EXPENSE" | "INCOME"
  >(mode === "INCOME" ? "INCOME" : "EXPENSE");
  const [editingTx, setEditingTx] = React.useState<TransactionDTO | null>(null);
  const [deletingTx, setDeletingTx] = React.useState<TransactionDTO | null>(
    null
  );
  const [isDeleting, setIsDeleting] = React.useState(false);

  const updateUrlParams = React.useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(currentSearchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "ALL") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      if (!("page" in updates)) {
        next.delete("page");
      }
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname);
    },
    [currentSearchParams, pathname, router]
  );

  React.useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      const trimmed = value.trim();
      updateUrlParams({ search: trimmed || null });
    }, 320);
  };

  const handleResetFilters = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    setSearchValue("");
    router.push(pathname);
  };

  const visibleFilterCategories = React.useMemo(() => {
    if (mode === "EXPENSE") return categories.filter((c) => c.type === "EXPENSE");
    if (mode === "INCOME") return categories.filter((c) => c.type === "INCOME");
    if (filters.type === "EXPENSE" || filters.type === "INCOME") {
      return categories.filter((c) => c.type === filters.type);
    }
    return categories;
  }, [categories, mode, filters.type]);

  const hasActiveFilters = Boolean(
    filters.search ||
      (mode === "ALL" && filters.type && filters.type !== "ALL") ||
      (filters.categoryId && filters.categoryId !== "ALL") ||
      (filters.account && filters.account !== "ALL") ||
      filters.startDate ||
      filters.endDate ||
      filters.sortBy !== "newest"
  );

  const handleOpenCreate = (type: "EXPENSE" | "INCOME") => {
    setEditingTx(null);
    setFormDefaultType(type);
    setFormOpen(true);
  };

  const handleOpenEdit = (tx: TransactionDTO) => {
    setEditingTx(tx);
    setFormDefaultType(tx.type);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setIsDeleting(true);
    const res = await deleteTransactionAction(deletingTx.id);
    setIsDeleting(false);

    if (!res.success) {
      toast.error(res.message ?? "Failed to delete transaction.");
      return;
    }

    toast.success(res.message ?? "Transaction deleted.");
    setDeletingTx(null);
    router.refresh();
  };

  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalCount);

  return (
    <div className="space-y-6">
      {/* Page Header & Standardized Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {mode === "EXPENSE"
              ? "Expense Records"
              : mode === "INCOME"
                ? "Income Records"
                : "Transaction History"}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {mode === "EXPENSE"
              ? "Record, filter, and review all your daily expenses."
              : mode === "INCOME"
                ? "Manually record and track all money you received."
                : "Complete searchable ledger of all income and expenses."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "ALL" ? (
            <>
              <Button
                type="button"
                variant="expense"
                size="sm"
                onClick={() => handleOpenCreate("EXPENSE")}
              >
                <Plus className="h-4 w-4" />
                Add Expense
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => handleOpenCreate("INCOME")}
              >
                <Plus className="h-4 w-4" />
                Add Income
              </Button>
            </>
          ) : mode === "EXPENSE" ? (
            <Button
              type="button"
              variant="expense"
              size="sm"
              onClick={() => handleOpenCreate("EXPENSE")}
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => handleOpenCreate("INCOME")}
            >
              <Plus className="h-4 w-4" />
              Add Income
            </Button>
          )}
        </div>
      </div>

      {/* Filtered Summary Info Cards — Metallic Emerald */}
      {mode === "ALL" ? (
        <div className="grid gap-5 sm:grid-cols-3">
          <Card className="clay-metallic-emerald">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                  Matching Income
                </p>
              </div>
              <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]">
                {formatPHP(summary.totalIncome)}
              </p>
              <p className="mt-1.5 text-xs text-emerald-100/75">
                Across filtered results
              </p>
            </CardContent>
          </Card>

          <Card className="clay-metallic-emerald">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-300" />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                  Matching Expenses
                </p>
              </div>
              <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]">
                {formatPHP(summary.totalExpenses)}
              </p>
              <p className="mt-1.5 text-xs text-emerald-100/75">
                Across filtered results
              </p>
            </CardContent>
          </Card>

          <Card className="clay-metallic-emerald">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-teal-200" />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                  Net Difference ({summary.count} records)
                </p>
              </div>
              <p
                className={cn(
                  "tabular-nums-currency mt-3 text-2xl font-bold drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]",
                  summary.netBalance < 0 ? "text-rose-200" : "text-white"
                )}
              >
                {formatSignedPHP(summary.netBalance)}
              </p>
              <p className="mt-1.5 text-xs text-emerald-100/75">
                Income minus expenses in view
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <Card className="clay-metallic-emerald">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    mode === "EXPENSE" ? "bg-rose-300" : "bg-emerald-300"
                  )}
                />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                  {mode === "EXPENSE" ? "Total Expenses" : "Total Income"}
                </p>
              </div>
              <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)] sm:text-3xl">
                {formatPHP(
                  mode === "EXPENSE"
                    ? summary.totalExpenses
                    : summary.totalIncome
                )}
              </p>
              <p className="mt-1.5 text-xs text-emerald-100/75">
                {hasActiveFilters
                  ? "Filtered period / criteria total"
                  : "All-time recorded total"}
              </p>
            </CardContent>
          </Card>

          <Card className="clay-metallic-emerald">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-teal-200" />
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                  Recorded Entries
                </p>
              </div>
              <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)] sm:text-3xl">
                {summary.count.toLocaleString("en-PH")}
              </p>
              <p className="mt-1.5 text-xs text-emerald-100/75">
                {summary.count > 0
                  ? `Average ${formatPHP(
                      (mode === "EXPENSE"
                        ? summary.totalExpenses
                        : summary.totalIncome) / summary.count
                    )} per record`
                  : "No matching records yet"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter Toolbar — Uniform Control Heights */}
      <Card>
        <CardContent className="space-y-3.5 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search description, category, or notes..."
                className="pl-10"
                aria-label="Search transactions"
              />
            </div>

            {mode === "ALL" ? (
              <div className="w-full sm:w-40">
                <NativeSelect
                  value={filters.type ?? "ALL"}
                  onChange={(e) =>
                    updateUrlParams({
                      type: e.target.value,
                      categoryId: null,
                    })
                  }
                  aria-label="Filter by transaction type"
                >
                  <option value="ALL">All Types</option>
                  <option value="EXPENSE">Expenses Only</option>
                  <option value="INCOME">Income Only</option>
                </NativeSelect>
              </div>
            ) : null}

            <div className="w-full sm:w-48">
              <NativeSelect
                value={filters.categoryId ?? "ALL"}
                onChange={(e) =>
                  updateUrlParams({ categoryId: e.target.value })
                }
                aria-label="Filter by category"
              >
                <option value="ALL">All Categories</option>
                {visibleFilterCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.isActive ? " (Inactive)" : ""}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="w-full sm:w-44">
              <NativeSelect
                value={filters.account ?? "ALL"}
                onChange={(e) => updateUrlParams({ account: e.target.value })}
                aria-label="Filter by payment account"
              >
                <option value="ALL">All Accounts</option>
                {PAYMENT_ACCOUNTS.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
                <option value="NONE">Unspecified</option>
              </NativeSelect>
            </div>

            <div className="w-full sm:w-44">
              <NativeSelect
                value={filters.sortBy}
                onChange={(e) => updateUrlParams({ sortBy: e.target.value })}
                aria-label="Sort transactions"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="highest">Sort: Highest Amount</option>
                <option value="lowest">Sort: Lowest Amount</option>
              </NativeSelect>
            </div>
          </div>

          {/* Date Range Row — Uniform h-10 & Responsive Mobile Width */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Date Range:</span>
            </div>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Input
                type="date"
                value={filters.startDate ?? ""}
                onChange={(e) =>
                  updateUrlParams({ startDate: e.target.value || null })
                }
                aria-label="Start date"
                className="min-w-[130px] flex-1 sm:w-40 sm:flex-none"
              />
              <span className="text-xs font-medium text-muted-foreground">
                to
              </span>
              <Input
                type="date"
                value={filters.endDate ?? ""}
                onChange={(e) =>
                  updateUrlParams({ endDate: e.target.value || null })
                }
                aria-label="End date"
                className="min-w-[130px] flex-1 sm:w-40 sm:flex-none"
              />
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="sm:ml-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Results List / Table */}
      {items.length === 0 ? (
        <EmptyState
          icon={
            mode === "INCOME" ? (
              <ArrowUpRight className="h-6 w-6 text-income" />
            ) : (
              <ArrowDownRight className="h-6 w-6 text-expense" />
            )
          }
          title={
            hasActiveFilters
              ? "No transactions match your filters"
              : mode === "EXPENSE"
                ? "No expenses recorded yet"
                : mode === "INCOME"
                  ? "No income recorded yet"
                  : "No transactions recorded yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search keywords, category, account, or date range."
              : mode === "EXPENSE"
                ? "Start recording your daily spending so Sento can track where every centavo goes."
                : mode === "INCOME"
                  ? "Record your salary, freelance earnings, or allowance to compare against expenses."
                  : "Add your first expense or income entry to see your complete financial history here."
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
              >
                Clear Filters
              </Button>
            ) : mode === "INCOME" ? (
              <Button
                type="button"
                size="sm"
                onClick={() => handleOpenCreate("INCOME")}
              >
                <Plus className="h-4 w-4" />
                Add Income
              </Button>
            ) : (
              <Button
                type="button"
                variant="expense"
                size="sm"
                onClick={() => handleOpenCreate("EXPENSE")}
              >
                <Plus className="h-4 w-4" />
                Add Expense
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date</th>
                  {mode === "ALL" ? <th className="px-4 py-3.5">Type</th> : null}
                  <th className="px-4 py-3.5">Account</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {items.map((tx) => {
                  const isExp = tx.type === "EXPENSE";
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => handleOpenEdit(tx)}
                      className="group cursor-pointer transition-colors hover:bg-secondary/45"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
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
                            <p className="truncate font-semibold text-foreground">
                              {tx.description}
                            </p>
                            {tx.notes ? (
                              <p className="max-w-xs truncate text-xs text-muted-foreground">
                                {tx.notes}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-sm text-foreground">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: tx.categoryColor }}
                          />
                          {tx.categoryName}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                        {formatDateString(tx.date, dateFormat)}
                      </td>
                      {mode === "ALL" ? (
                        <td className="px-4 py-3.5">
                          <Badge variant={isExp ? "expense" : "income"}>
                            {isExp ? "Expense" : "Income"}
                          </Badge>
                        </td>
                      ) : null}
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {tx.account ? (
                          <Badge variant="neutral">{tx.account}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground/60">
                            —
                          </span>
                        )}
                      </td>
                      <td
                        className={cn(
                          "tabular-nums-currency px-4 py-3.5 text-right font-bold whitespace-nowrap",
                          isExp ? "text-expense" : "text-income"
                        )}
                      >
                        {isExp ? "-" : "+"}
                        {formatPHP(tx.amount)}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleOpenEdit(tx)}
                            aria-label={`Edit ${tx.description}`}
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 hover:text-expense"
                            onClick={() => setDeletingTx(tx)}
                            aria-label={`Delete ${tx.description}`}
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-border/80 md:hidden">
            {items.map((tx) => {
              const isExp = tx.type === "EXPENSE";
              return (
                <div
                  key={tx.id}
                  onClick={() => handleOpenEdit(tx)}
                  className="flex cursor-pointer items-start justify-between gap-3 p-4 transition-colors active:bg-secondary/50"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="clay-pill mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${tx.categoryColor}1C`,
                        color: tx.categoryColor,
                      }}
                    >
                      <CategoryIcon name={tx.categoryIcon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {tx.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>{tx.categoryName}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDateString(tx.date, dateFormat)}
                        </span>
                        {tx.account ? (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Wallet className="h-3 w-3" />
                              {tx.account}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span
                      className={cn(
                        "tabular-nums-currency text-sm font-bold",
                        isExp ? "text-expense" : "text-income"
                      )}
                    >
                      {isExp ? "-" : "+"}
                      {formatPHP(tx.amount)}
                    </span>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(tx)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        aria-label={`Edit ${tx.description}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTx(tx)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-expense-soft hover:text-expense"
                        aria-label={`Delete ${tx.description}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-3 border-t border-border bg-secondary/35 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-semibold text-foreground">
                {startItem}–{endItem}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground">{totalCount}</span>{" "}
              transactions
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => updateUrlParams({ page: String(page - 1) })}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-xs font-semibold text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => updateUrlParams({ page: String(page + 1) })}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Create / Edit Modal */}
      <TransactionFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultType={formDefaultType}
        lockType={mode !== "ALL" && !editingTx}
        editingTransaction={editingTx}
        categories={categories}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
        title={
          deletingTx?.type === "EXPENSE" ? "Delete Expense?" : "Delete Income?"
        }
        description={
          deletingTx
            ? `Are you sure you want to permanently delete "${deletingTx.description}" (${formatPHP(
                deletingTx.amount
              )})? Your totals, budgets, and analytics will update immediately.`
            : ""
        }
        confirmLabel="Delete"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
