"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownRight, ArrowUpRight, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_ACCOUNTS } from "@/lib/constants";
import { getManilaDateString } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  transactionSchema,
  type TransactionFormInput,
} from "@/lib/validations/transaction";
import type {
  CategoryDTO,
  TransactionDTO,
  TransactionType,
} from "@/types/sento";

interface TransactionFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: TransactionType;
  lockType?: boolean;
  editingTransaction?: TransactionDTO | null;
  categories: CategoryDTO[];
  onSaved?: () => void;
}

export function TransactionFormModal({
  open,
  onOpenChange,
  defaultType = "EXPENSE",
  lockType = false,
  editingTransaction = null,
  categories,
  onSaved,
}: TransactionFormModalProps) {
  const router = useRouter();
  const isEditing = Boolean(editingTransaction);

  const form = useForm<TransactionFormInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: editingTransaction?.type ?? defaultType,
      amount: editingTransaction ? editingTransaction.amount.toFixed(2) : "",
      description: editingTransaction?.description ?? "",
      categoryId: editingTransaction?.categoryId ?? "",
      date: editingTransaction?.date ?? "",
      account: editingTransaction?.account ?? "",
      notes: editingTransaction?.notes ?? "",
    },
  });

  const selectedType = useWatch({ control: form.control, name: "type" });

  const availableCategories = React.useMemo(() => {
    return categories.filter((c) => {
      if (c.type !== selectedType) return false;
      if (c.isActive) return true;
      return editingTransaction?.categoryId === c.id;
    });
  }, [categories, selectedType, editingTransaction]);

  const wasOpenRef = React.useRef(false);
  const lastEditIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const editId = editingTransaction?.id ?? null;
    if (!open) {
      wasOpenRef.current = false;
      lastEditIdRef.current = null;
      return;
    }

    const shouldReset = !wasOpenRef.current || lastEditIdRef.current !== editId;
    wasOpenRef.current = true;
    lastEditIdRef.current = editId;

    if (!shouldReset) return;

    const initialType = editingTransaction?.type ?? defaultType;
    const matchingCats = categories.filter(
      (c) =>
        c.type === initialType &&
        (c.isActive || editingTransaction?.categoryId === c.id)
    );
    const defaultCategoryId =
      editingTransaction?.categoryId ?? matchingCats[0]?.id ?? "";

    form.reset({
      type: initialType,
      amount: editingTransaction ? editingTransaction.amount.toFixed(2) : "",
      description: editingTransaction?.description ?? "",
      categoryId: defaultCategoryId,
      date: editingTransaction?.date ?? getManilaDateString(),
      account: editingTransaction?.account ?? "",
      notes: editingTransaction?.notes ?? "",
    });
  }, [open, editingTransaction, defaultType, categories, form]);

  React.useEffect(() => {
    if (!open) return;
    const currentCatId = form.getValues("categoryId");
    const valid = availableCategories.some((c) => c.id === currentCatId);
    if (!valid && availableCategories.length > 0) {
      form.setValue("categoryId", availableCategories[0].id, {
        shouldValidate: false,
      });
    }
  }, [selectedType, availableCategories, form, open]);

  const isExpense = selectedType === "EXPENSE";
  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = async (values: TransactionFormInput) => {
    const result =
      isEditing && editingTransaction
        ? await updateTransactionAction(editingTransaction.id, values)
        : await createTransactionAction(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          if (messages?.[0]) {
            form.setError(field as keyof TransactionFormInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
      toast.error(result.message ?? "Unable to save transaction.");
      return;
    }

    toast.success(result.message ?? "Saved successfully.");
    onOpenChange(false);
    router.refresh();
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? isExpense
                ? "Edit Expense"
                : "Edit Income"
              : isExpense
                ? "Add Expense"
                : "Add Income"}
          </DialogTitle>
          <DialogDescription>
            {isExpense
              ? "Record money spent. Every centavo counts."
              : "Manually record income you received."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Clay Segmented Type Switcher */}
          {!lockType ? (
            <div className="clay-inset grid grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-secondary/70 p-1.5">
              <button
                type="button"
                onClick={() => form.setValue("type", "EXPENSE")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer",
                  isExpense
                    ? "clay-btn-surface bg-card text-expense"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ArrowDownRight className="h-4 w-4" />
                Expense
              </button>
              <button
                type="button"
                onClick={() => form.setValue("type", "INCOME")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer",
                  !isExpense
                    ? "clay-btn-surface bg-card text-income"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <ArrowUpRight className="h-4 w-4" />
                Income
              </button>
            </div>
          ) : null}

          {/* 1. Amount — Standardized Prominent Clay Field */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Amount (PHP) *</Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-bold",
                  isExpense ? "text-expense" : "text-income"
                )}
              >
                ₱
              </span>
              <Input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                autoFocus
                className="tabular-nums-currency h-12 pl-9 text-2xl font-bold tracking-tight"
                aria-invalid={Boolean(form.formState.errors.amount)}
                {...form.register("amount")}
              />
            </div>
            {form.formState.errors.amount ? (
              <p className="text-xs font-medium text-expense">
                {form.formState.errors.amount.message}
              </p>
            ) : null}
          </div>

          {/* 2. Description */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-description">Description *</Label>
            <Input
              id="tx-description"
              type="text"
              placeholder={
                isExpense
                  ? "e.g. Lunch at Jollibee, Jeepney fare, Meralco bill"
                  : "e.g. Monthly salary, Freelance design payout"
              }
              aria-invalid={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-xs font-medium text-expense">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          {/* 3. Category & 4. Date */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-category">Category *</Label>
              <NativeSelect
                id="tx-category"
                aria-invalid={Boolean(form.formState.errors.categoryId)}
                {...form.register("categoryId")}
              >
                <option value="" disabled>
                  Select category
                </option>
                {availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {!cat.isActive ? " (Inactive)" : ""}
                  </option>
                ))}
              </NativeSelect>
              {form.formState.errors.categoryId ? (
                <p className="text-xs font-medium text-expense">
                  {form.formState.errors.categoryId.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-date">
                {isExpense ? "Date *" : "Date Received *"}
              </Label>
              <Input
                id="tx-date"
                type="date"
                aria-invalid={Boolean(form.formState.errors.date)}
                {...form.register("date")}
              />
              {form.formState.errors.date ? (
                <p className="text-xs font-medium text-expense">
                  {form.formState.errors.date.message}
                </p>
              ) : null}
            </div>
          </div>

          {/* 5. Payment Account (Optional Label) */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-account">Payment Account (Optional)</Label>
            <NativeSelect id="tx-account" {...form.register("account")}>
              <option value="">None / Unspecified</option>
              {PAYMENT_ACCOUNTS.map((acc) => (
                <option key={acc} value={acc}>
                  {acc}
                </option>
              ))}
            </NativeSelect>
          </div>

          {/* 6. Notes (Optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-notes">Notes (Optional)</Label>
            <Textarea
              id="tx-notes"
              rows={2}
              placeholder="Add any extra context, receipt details, or reminders..."
              {...form.register("notes")}
            />
            {form.formState.errors.notes ? (
              <p className="text-xs font-medium text-expense">
                {form.formState.errors.notes.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              disabled={isSubmitting || availableCategories.length === 0}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : isExpense ? (
                "Save Expense"
              ) : (
                "Save Income"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
