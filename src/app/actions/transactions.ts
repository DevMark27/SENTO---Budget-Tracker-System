"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { parseManilaDateStart } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import {
  transactionSchema,
  type TransactionFormInput,
} from "@/lib/validations/transaction";
import type { ActionResult } from "@/types/sento";

function revalidateFinanceRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/income");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
  revalidatePath("/budgets");
  revalidatePath("/categories");
}

export async function createTransactionAction(
  input: TransactionFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();

    // Enforce category existence, active status, and strict type match
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      return {
        success: false,
        message: "Selected category does not exist.",
        fieldErrors: { categoryId: ["Selected category was not found."] },
      };
    }

    if (category.type !== data.type) {
      return {
        success: false,
        message:
          data.type === "EXPENSE"
            ? "An expense cannot use an income category."
            : "An income record cannot use an expense category.",
        fieldErrors: {
          categoryId: ["Category type must match the transaction type."],
        },
      };
    }

    if (!category.isActive) {
      return {
        success: false,
        message: "Inactive categories cannot be assigned to new transactions.",
        fieldErrors: {
          categoryId: ["This category is inactive. Choose an active category."],
        },
      };
    }

    const created = await prisma.transaction.create({
      data: {
        type: data.type,
        description: data.description,
        amount: new Prisma.Decimal(data.amount),
        categoryId: data.categoryId,
        date: parseManilaDateStart(data.date),
        account: data.account,
        notes: data.notes,
        userId: DEFAULT_USER_ID,
      },
      select: { id: true },
    });

    revalidateFinanceRoutes();

    return {
      success: true,
      message:
        data.type === "EXPENSE"
          ? "Expense recorded successfully."
          : "Income recorded successfully.",
      data: { id: created.id },
    };
  } catch (error) {
    console.error("createTransactionAction error:", error);
    return {
      success: false,
      message: "Failed to save transaction. Please try again.",
    };
  }
}

export async function updateTransactionAction(
  id: string,
  input: TransactionFormInput
): Promise<ActionResult<{ id: string }>> {
  if (!id || id.trim().length === 0) {
    return { success: false, message: "Invalid transaction ID." };
  }

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();

    const existing = await prisma.transaction.findUnique({
      where: { id },
    });

    if (!existing) {
      return {
        success: false,
        message: "Transaction not found. It may have been deleted.",
      };
    }

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      return {
        success: false,
        message: "Selected category does not exist.",
        fieldErrors: { categoryId: ["Selected category was not found."] },
      };
    }

    if (category.type !== data.type) {
      return {
        success: false,
        message:
          data.type === "EXPENSE"
            ? "An expense cannot use an income category."
            : "An income record cannot use an expense category.",
        fieldErrors: {
          categoryId: ["Category type must match the transaction type."],
        },
      };
    }

    // Allow keeping the existing inactive category on edit, but forbid switching to a different inactive one
    if (!category.isActive && category.id !== existing.categoryId) {
      return {
        success: false,
        message: "Cannot switch to an inactive category.",
        fieldErrors: {
          categoryId: ["Choose an active category."],
        },
      };
    }

    await prisma.transaction.update({
      where: { id },
      data: {
        type: data.type,
        description: data.description,
        amount: new Prisma.Decimal(data.amount),
        categoryId: data.categoryId,
        date: parseManilaDateStart(data.date),
        account: data.account,
        notes: data.notes,
      },
    });

    revalidateFinanceRoutes();

    return {
      success: true,
      message:
        data.type === "EXPENSE"
          ? "Expense updated successfully."
          : "Income updated successfully.",
      data: { id },
    };
  } catch (error) {
    console.error("updateTransactionAction error:", error);
    return {
      success: false,
      message: "Failed to update transaction. Please try again.",
    };
  }
}

export async function deleteTransactionAction(
  id: string
): Promise<ActionResult> {
  if (!id || id.trim().length === 0) {
    return { success: false, message: "Invalid transaction ID." };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.transaction.findUnique({
      where: { id },
      select: { id: true, type: true },
    });

    if (!existing) {
      return { success: false, message: "Transaction not found." };
    }

    await prisma.transaction.delete({ where: { id } });
    revalidateFinanceRoutes();

    return {
      success: true,
      message:
        existing.type === "EXPENSE"
          ? "Expense deleted."
          : "Income record deleted.",
    };
  } catch (error) {
    console.error("deleteTransactionAction error:", error);
    return {
      success: false,
      message: "Failed to delete transaction. Please try again.",
    };
  }
}
