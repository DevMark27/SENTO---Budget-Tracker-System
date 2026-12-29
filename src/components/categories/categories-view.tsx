"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import {
  createCategoryAction,
  deleteCategoryAction,
  toggleCategoryActiveAction,
  updateCategoryAction,
} from "@/app/actions/categories";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  categorySchema,
  type CategoryFormInput,
} from "@/lib/validations/category";
import type { CategoryDTO, TransactionType } from "@/types/sento";

interface CategoriesViewProps {
  categories: CategoryDTO[];
}

export function CategoriesView({ categories }: CategoriesViewProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] =
    React.useState<CategoryDTO | null>(null);
  const [deletingCategory, setDeletingCategory] =
    React.useState<CategoryDTO | null>(null);
  const [isMutating, setIsMutating] = React.useState(false);

  const expenseCategories = React.useMemo(
    () => categories.filter((c) => c.type === "EXPENSE"),
    [categories]
  );
  const incomeCategories = React.useMemo(
    () => categories.filter((c) => c.type === "INCOME"),
    [categories]
  );

  const form = useForm<CategoryFormInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      type: "EXPENSE",
      icon: "tag",
      color: "#16A875",
    },
  });

  const watchedIcon = useWatch({ control: form.control, name: "icon" });
  const watchedColor = useWatch({ control: form.control, name: "color" });

  const openCreate = (type: TransactionType) => {
    setEditingCategory(null);
    form.reset({
      name: "",
      type,
      icon: type === "EXPENSE" ? "shopping-bag" : "briefcase",
      color: type === "EXPENSE" ? "#3B82F6" : "#16A875",
    });
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryDTO) => {
    setEditingCategory(cat);
    form.reset({
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
      color: cat.color,
    });
    setModalOpen(true);
  };

  const isTypeLocked =
    Boolean(editingCategory) &&
    ((editingCategory?.transactionCount ?? 0) > 0 ||
      (editingCategory?.budgetCount ?? 0) > 0);

  const onSubmit = async (values: CategoryFormInput) => {
    const payload: CategoryFormInput = {
      ...values,
      type:
        isTypeLocked && editingCategory ? editingCategory.type : values.type,
    };
    const res = editingCategory
      ? await updateCategoryAction(editingCategory.id, payload)
      : await createCategoryAction(payload);

    if (!res.success) {
      if (res.fieldErrors) {
        for (const [field, messages] of Object.entries(res.fieldErrors)) {
          if (messages?.[0]) {
            form.setError(field as keyof CategoryFormInput, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }
      toast.error(res.message ?? "Unable to save category.");
      return;
    }

    toast.success(res.message ?? "Category saved.");
    setModalOpen(false);
    router.refresh();
  };

  const handleToggleActive = async (cat: CategoryDTO) => {
    setIsMutating(true);
    const res = await toggleCategoryActiveAction(cat.id, !cat.isActive);
    setIsMutating(false);

    if (!res.success) {
      toast.error(res.message ?? "Unable to update category status.");
      return;
    }
    toast.success(res.message ?? "Category updated.");
    router.refresh();
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    setIsMutating(true);
    const res = await deleteCategoryAction(deletingCategory.id);
    setIsMutating(false);

    if (!res.success) {
      toast.error(res.message ?? "Unable to delete category.");
      return;
    }
    toast.success(res.message ?? "Category deleted.");
    setDeletingCategory(null);
    router.refresh();
  };

  const renderCategorySection = (
    title: string,
    description: string,
    type: TransactionType,
    list: CategoryDTO[]
  ) => {
    const activeCount = list.filter((c) => c.isActive).length;

    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <span>{title}</span>
              <Badge variant={type === "EXPENSE" ? "expense" : "income"}>
                {activeCount} active
              </Badge>
            </CardTitle>
            <CardDescription className="mt-1">{description}</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openCreate(type)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </CardHeader>

        <CardContent className="space-y-2.5">
          {list.map((cat) => {
            const isReferenced = cat.transactionCount > 0 || cat.budgetCount > 0;
            return (
              <div
                key={cat.id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border border-border/80 px-3.5 py-3 transition-all",
                  cat.isActive
                    ? "clay-pill bg-background/70 hover:bg-secondary/50"
                    : "clay-inset bg-secondary/40 opacity-70"
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="clay-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${cat.color}1F`,
                      color: cat.color,
                    }}
                  >
                    <CategoryIcon name={cat.icon} className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {cat.name}
                      </p>
                      {!cat.isActive ? (
                        <Badge variant="neutral">Inactive</Badge>
                      ) : null}
                      {cat.isDefault ? (
                        <span className="text-[11px] text-muted-foreground">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {cat.transactionCount} transaction
                      {cat.transactionCount === 1 ? "" : "s"}
                      {cat.budgetCount > 0
                        ? ` · ${cat.budgetCount} budget${
                            cat.budgetCount === 1 ? "" : "s"
                          }`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => openEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    title="Edit category"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={isMutating}
                    onClick={() => handleToggleActive(cat)}
                    aria-label={
                      cat.isActive
                        ? `Deactivate ${cat.name}`
                        : `Reactivate ${cat.name}`
                    }
                    title={
                      cat.isActive
                        ? "Deactivate (keeps history)"
                        : "Reactivate category"
                    }
                  >
                    {cat.isActive ? (
                      <PowerOff className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <Power className="h-3.5 w-3.5 text-income" />
                    )}
                  </Button>

                  {!isReferenced ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:text-expense"
                      onClick={() => setDeletingCategory(cat)}
                      aria-label={`Delete ${cat.name}`}
                      title="Delete unused category"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Category Management
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Organize expense and income categories. Categories with transactions
            can be deactivated without losing history.
          </p>
        </div>

        <Button type="button" size="sm" onClick={() => openCreate("EXPENSE")}>
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {renderCategorySection(
          "Expense Categories",
          "Used exclusively for expense records and monthly budgets",
          "EXPENSE",
          expenseCategories
        )}
        {renderCategorySection(
          "Income Categories",
          "Used exclusively for manual income records",
          "INCOME",
          incomeCategories
        )}
      </div>

      {/* Create / Edit Category Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Category" : "Create Category"}
            </DialogTitle>
            <DialogDescription>
              Customize the name, icon, color, and transaction type.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category Name *</Label>
                <Input
                  id="cat-name"
                  placeholder="e.g. Groceries, Side Hustle"
                  {...form.register("name")}
                />
                {form.formState.errors.name ? (
                  <p className="text-xs font-medium text-expense">
                    {form.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-type">Category Type *</Label>
                {isTypeLocked && editingCategory ? (
                  <div className="clay-inset flex h-10 items-center justify-between rounded-xl border border-input bg-secondary/50 px-3.5 text-sm font-medium text-foreground">
                    <span>
                      {editingCategory.type === "EXPENSE" ? "Expense" : "Income"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      In use
                    </span>
                  </div>
                ) : (
                  <NativeSelect id="cat-type" {...form.register("type")}>
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </NativeSelect>
                )}
                {form.formState.errors.type ? (
                  <p className="text-xs font-medium text-expense">
                    {form.formState.errors.type.message}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Color Picker */}
            <div className="space-y-2">
              <Label>Category Color</Label>
              <div className="flex flex-wrap gap-2.5">
                {CATEGORY_COLOR_OPTIONS.map((hex) => {
                  const selected = watchedColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => form.setValue("color", hex)}
                      className={cn(
                        "clay-pill flex h-8 w-8 items-center justify-center rounded-full transition-transform cursor-pointer",
                        selected
                          ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-card"
                          : "hover:scale-105"
                      )}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select color ${hex}`}
                    >
                      {selected ? (
                        <Check className="h-4 w-4 text-primary-foreground" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon Picker */}
            <div className="space-y-2">
              <Label>Category Icon</Label>
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                {CATEGORY_ICON_OPTIONS.map((opt) => {
                  const selected = watchedIcon === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => form.setValue("icon", opt.value)}
                      title={opt.label}
                      className={cn(
                        "flex h-10 w-full items-center justify-center rounded-xl border transition-all cursor-pointer",
                        selected
                          ? "clay-pill border-primary bg-income-soft text-primary"
                          : "clay-inset border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                      aria-label={opt.label}
                    >
                      <CategoryIcon name={opt.value} className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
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
                ) : editingCategory ? (
                  "Save Changes"
                ) : (
                  "Create Category"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        title="Delete Category?"
        description={
          deletingCategory
            ? `Permanently delete "${deletingCategory.name}"? This category currently has no linked transactions or budgets.`
            : ""
        }
        confirmLabel="Delete Category"
        loading={isMutating}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
