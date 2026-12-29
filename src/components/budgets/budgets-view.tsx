"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Loader2,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  copyPreviousMonthBudgetsAction,
  deleteBudgetAction,
  upsertBudgetAction,
} from "@/app/actions/budgets";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PeriodStepper } from "@/components/ui/period-stepper";
import { NativeSelect } from "@/components/ui/select";
import { formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import { budgetSchema, type BudgetFormInput } from "@/lib/validations/budget";
import type {
  BudgetItemDTO,
  BudgetOverviewDTO,
  CategoryDTO,
} from "@/types/sento";

interface BudgetsViewProps {
  overview: BudgetOverviewDTO;
  expenseCategories: CategoryDTO[];
}

function shiftMonth(year: number, month: number, delta: number) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
  };
}

export function BudgetsView({ overview, expenseCategories }: BudgetsViewProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] =
    React.useState<BudgetItemDTO | null>(null);
  const [deletingBudget, setDeletingBudget] =
    React.useState<BudgetItemDTO | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isCopying, setIsCopying] = React.useState(false);

  const activeExpenseCategories = React.useMemo(
    () => expenseCategories.filter((c) => c.type === "EXPENSE" && c.isActive),
    [expenseCategories]
  );

  const budgetedCategoryIds = React.useMemo(
    () => new Set(overview.items.map((item) => item.categoryId)),
    [overview.items]
  );

  const availableCategoriesForNew = React.useMemo(
    () => activeExpenseCategories.filter((c) => !budgetedCategoryIds.has(c.id)),
    [activeExpenseCategories, budgetedCategoryIds]
  );

  const form = useForm<BudgetFormInput>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      categoryId: "",
      amount: "",
      month: overview.month,
      year: overview.year,
    },
  });

  const navigateMonth = (year: number, month: number) => {
    const mStr = `${year}-${String(month).padStart(2, "0")}`;
    router.push(`/budgets?month=${mStr}`);
  };

  const openCreateModal = () => {
    setEditingBudget(null);
    form.reset({
      categoryId:
        availableCategoriesForNew[0]?.id ?? activeExpenseCategories[0]?.id ?? "",
      amount: "",
      month: overview.month,
      year: overview.year,
    });
    setModalOpen(true);
  };

  const openEditModal = (item: BudgetItemDTO) => {
    setEditingBudget(item);
    form.reset({
      categoryId: item.categoryId,
      amount: item.limit.toFixed(2),
      month: item.month,
      year: item.year,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: BudgetFormInput) => {
    const res = await upsertBudgetAction({
      ...values,
      categoryId: editingBudget?.categoryId ?? values.categoryId,
      month: overview.month,
      year: overview.year,
    });

    if (!res.success) {
      if (res.fieldErrors) {
        for (const [field, messages] of Object.entries(res.fieldErrors)) {
          if (messages?.[0]) {
            form.setError(field as keyof BudgetFormInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
      toast.error(res.message ?? "Unable to save budget.");
      return;
    }

    toast.success(res.message ?? "Budget saved.");
    setModalOpen(false);
    router.refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deletingBudget) return;
    setIsDeleting(true);
    const res = await deleteBudgetAction(deletingBudget.id);
    setIsDeleting(false);

    if (!res.success) {
      toast.error(res.message ?? "Failed to delete budget.");
      return;
    }

    toast.success(res.message ?? "Budget removed.");
    setDeletingBudget(null);
    router.refresh();
  };

  const handleCopyPrevious = async () => {
    setIsCopying(true);
    const res = await copyPreviousMonthBudgetsAction(
      overview.year,
      overview.month
    );
    setIsCopying(false);

    if (!res.success) {
      toast.error(res.message ?? "Unable to copy previous month budgets.");
      return;
    }
    toast.success(res.message ?? "Copied previous month budgets.");
    router.refresh();
  };

  const prev = shiftMonth(overview.year, overview.month, -1);
  const next = shiftMonth(overview.year, overview.month, 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Monthly Category Budgets
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Set monthly spending limits per expense category. Budgets monitor
            progress and never block recording expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PeriodStepper
            label={overview.monthLabel}
            onPrevious={() => navigateMonth(prev.year, prev.month)}
            onNext={() => navigateMonth(next.year, next.month)}
            previousLabel="Previous month"
            nextLabel="Next month"
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyPrevious}
            disabled={isCopying}
          >
            <Copy className="h-3.5 w-3.5" />
            {isCopying ? "Copying..." : "Copy Last Month"}
          </Button>

          <Button type="button" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Set Budget
          </Button>
        </div>
      </div>

      {/* Overview Info Cards — Metallic Emerald */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="clay-metallic-emerald">
          <CardContent className="p-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-200" />
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                Total Budgeted
              </p>
            </div>
            <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]">
              {formatPHP(overview.totalBudgeted)}
            </p>
            <p className="mt-1.5 text-xs text-emerald-100/75">
              Across {overview.items.length} category limit
              {overview.items.length === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card className="clay-metallic-emerald">
          <CardContent className="p-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-300" />
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                Spent (Budgeted)
              </p>
            </div>
            <p className="tabular-nums-currency mt-3 text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]">
              {formatPHP(overview.totalSpentInBudgeted)}
            </p>
            <p className="mt-1.5 text-xs text-emerald-100/75">
              {overview.overallPercentConsumed}% of budgeted total consumed
            </p>
          </CardContent>
        </Card>

        <Card className="clay-metallic-emerald">
          <CardContent className="p-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-300" />
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                Remaining Budget
              </p>
            </div>
            <p
              className={cn(
                "tabular-nums-currency mt-3 text-2xl font-bold drop-shadow-[0_1px_2px_rgba(4,28,20,0.35)]",
                overview.totalRemaining < 0 ? "text-rose-200" : "text-white"
              )}
            >
              {overview.totalRemaining < 0
                ? `-${formatPHP(Math.abs(overview.totalRemaining))}`
                : formatPHP(overview.totalRemaining)}
            </p>
            <p className="mt-1.5 text-xs text-emerald-100/75">
              {overview.totalRemaining < 0
                ? "Over overall budget"
                : "Available in budgeted categories"}
            </p>
          </CardContent>
        </Card>

        <Card className="clay-metallic-emerald">
          <CardContent className="p-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100/90">
                Status Alerts
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {overview.exceededCount > 0 ? (
                <span className="inline-flex items-center rounded-full border border-rose-300/40 bg-rose-950/45 px-2.5 py-0.5 text-xs font-semibold text-rose-100">
                  {overview.exceededCount} Exceeded
                </span>
              ) : null}
              {overview.warningCount > 0 ? (
                <span className="inline-flex items-center rounded-full border border-amber-300/40 bg-amber-950/45 px-2.5 py-0.5 text-xs font-semibold text-amber-100">
                  {overview.warningCount} Warning
                </span>
              ) : null}
              {overview.exceededCount === 0 && overview.warningCount === 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/40 bg-white/18 px-2.5 py-0.5 text-xs font-semibold text-white">
                  <CheckCircle2 className="h-3 w-3" />
                  All On Track
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-xs text-emerald-100/75">
              Warning starts at {overview.warningThreshold}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Budgets Grid */}
      {overview.items.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-6 w-6 text-primary" />}
          title={`No budgets set for ${overview.monthLabel}`}
          description="Establish monthly spending targets for categories like Food, Transportation, or Shopping to monitor your habits."
          action={
            <Button type="button" size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create First Budget
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {overview.items.map((item) => {
            const barWidth = Math.min(Math.max(item.percentConsumed, 0), 100);
            const isExceeded = item.status === "exceeded";
            const isWarning = item.status === "warning";

            return (
              <Card key={item.id} className="clay-card-interactive">
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="clay-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: `${item.categoryColor}1C`,
                        color: item.categoryColor,
                      }}
                    >
                      <CategoryIcon name={item.categoryIcon} className="h-5 w-5" />
                    </span>
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <span>{item.categoryName}</span>
                        {!item.categoryIsActive ? (
                          <Badge variant="neutral">Inactive</Badge>
                        ) : null}
                      </CardTitle>
                      <CardDescription className="mt-0.5 tabular-nums-currency">
                        Monthly limit: {formatPHP(item.limit)}
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Badge
                      variant={
                        isExceeded
                          ? "expense"
                          : isWarning
                            ? "warning"
                            : "income"
                      }
                    >
                      {isExceeded ? (
                        <>
                          <AlertTriangle className="h-3 w-3" />
                          Exceeded
                        </>
                      ) : isWarning ? (
                        "Warning"
                      ) : (
                        "Normal"
                      )}
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.categoryName} budget`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:text-expense"
                      onClick={() => setDeletingBudget(item)}
                      aria-label={`Delete ${item.categoryName} budget`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3.5">
                  <div className="clay-inset h-3 w-full overflow-hidden rounded-full bg-secondary p-0.5">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        isExceeded
                          ? "bg-expense"
                          : isWarning
                            ? "bg-warning"
                            : "bg-income"
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Spent</p>
                      <p className="tabular-nums-currency mt-0.5 font-semibold text-foreground">
                        {formatPHP(item.spent)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">
                        {item.remaining < 0 ? "Over by" : "Remaining"}
                      </p>
                      <p
                        className={cn(
                          "tabular-nums-currency mt-0.5 font-semibold",
                          item.remaining < 0 ? "text-expense" : "text-income"
                        )}
                      >
                        {formatPHP(Math.abs(item.remaining))}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Consumed</p>
                      <p
                        className={cn(
                          "tabular-nums-currency mt-0.5 font-semibold",
                          isExceeded
                            ? "text-expense"
                            : isWarning
                              ? "text-warning"
                              : "text-foreground"
                        )}
                      >
                        {item.percentConsumed}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Set / Edit Budget Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBudget ? "Edit Monthly Budget" : "Set Monthly Budget"}
            </DialogTitle>
            <DialogDescription>
              Configure a spending target for {overview.monthLabel}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Expense Category *</Label>
              {editingBudget ? (
                <div className="clay-inset flex h-10 items-center gap-2.5 rounded-xl border border-input bg-secondary/50 px-3.5 text-sm font-medium text-foreground">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: editingBudget.categoryColor }}
                  />
                  <span>{editingBudget.categoryName}</span>
                </div>
              ) : (
                <NativeSelect
                  id="budget-category"
                  {...form.register("categoryId")}
                >
                  <option value="" disabled>
                    Select expense category
                  </option>
                  {activeExpenseCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                      {budgetedCategoryIds.has(cat.id)
                        ? " (Updates existing)"
                        : ""}
                    </option>
                  ))}
                </NativeSelect>
              )}
              {form.formState.errors.categoryId ? (
                <p className="text-xs font-medium text-expense">
                  {form.formState.errors.categoryId.message}
                </p>
              ) : null}
            </div>

            {/* Standardized Prominent Amount Field matching TransactionFormModal */}
            <div className="space-y-1.5">
              <Label htmlFor="budget-amount">Monthly Limit (PHP) *</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-bold text-primary">
                  ₱
                </span>
                <Input
                  id="budget-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="5000.00"
                  className="tabular-nums-currency h-12 pl-9 text-2xl font-bold tracking-tight"
                  {...form.register("amount")}
                />
              </div>
              {form.formState.errors.amount ? (
                <p className="text-xs font-medium text-expense">
                  {form.formState.errors.amount.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                disabled={form.formState.isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Budget"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingBudget)}
        onOpenChange={(open) => {
          if (!open) setDeletingBudget(null);
        }}
        title="Remove Monthly Budget?"
        description={
          deletingBudget
            ? `Remove the ${overview.monthLabel} budget limit for "${deletingBudget.categoryName}"? Your recorded expenses will not be affected.`
            : ""
        }
        confirmLabel="Remove Budget"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
