"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { getPreviousMonth } from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { budgetSchema, type BudgetFormInput } from "@/lib/validations/budget";
import type { ActionResult } from "@/types/sento";

function revalidateBudgetRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

export async function upsertBudgetAction(
  input: BudgetFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the budget details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      return {
        success: false,
        message: "Selected category was not found.",
        fieldErrors: { categoryId: ["Invalid category."] },
      };
    }

    if (category.type !== "EXPENSE") {
      return {
        success: false,
        message: "Monthly budgets can only be set for expense categories.",
        fieldErrors: { categoryId: ["Choose an expense category."] },
      };
    }

    const budget = await prisma.budget.upsert({
      where: {
        categoryId_month_year: {
          categoryId: data.categoryId,
          month: data.month,
          year: data.year,
        },
      },
      update: {
        amount: new Prisma.Decimal(data.amount),
      },
      create: {
        categoryId: data.categoryId,
        amount: new Prisma.Decimal(data.amount),
        month: data.month,
        year: data.year,
        userId: DEFAULT_USER_ID,
      },
      select: { id: true },
    });

    revalidateBudgetRoutes();

    return {
      success: true,
      message: `Monthly budget for "${category.name}" saved.`,
      data: { id: budget.id },
    };
  } catch (error) {
    console.error("upsertBudgetAction error:", error);
    return {
      success: false,
      message: "Failed to save budget.",
    };
  }
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
  if (!id) {
    return { success: false, message: "Invalid budget ID." };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.budget.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!existing) {
      return { success: false, message: "Budget not found." };
    }

    await prisma.budget.delete({ where: { id } });
    revalidateBudgetRoutes();

    return {
      success: true,
      message: `Budget for "${existing.category.name}" removed.`,
    };
  } catch (error) {
    console.error("deleteBudgetAction error:", error);
    return {
      success: false,
      message: "Failed to remove budget.",
    };
  }
}

export async function copyPreviousMonthBudgetsAction(
  targetYear: number,
  targetMonth: number
): Promise<ActionResult<{ copiedCount: number }>> {
  try {
    const prisma = getPrisma();
    const prev = getPreviousMonth(targetYear, targetMonth);

    const prevBudgets = await prisma.budget.findMany({
      where: {
        year: prev.year,
        month: prev.month,
        category: { isActive: true, type: "EXPENSE" },
      },
    });

    if (prevBudgets.length === 0) {
      return {
        success: false,
        message: "No budgets found in the previous month to copy.",
      };
    }

    let copiedCount = 0;
    for (const prevBudget of prevBudgets) {
      await prisma.budget.upsert({
        where: {
          categoryId_month_year: {
            categoryId: prevBudget.categoryId,
            month: targetMonth,
            year: targetYear,
          },
        },
        update: {},
        create: {
          categoryId: prevBudget.categoryId,
          amount: prevBudget.amount,
          month: targetMonth,
          year: targetYear,
          userId: DEFAULT_USER_ID,
        },
      });
      copiedCount += 1;
    }

    revalidateBudgetRoutes();

    return {
      success: true,
      message: `Copied ${copiedCount} budget(s) from the previous month.`,
      data: { copiedCount },
    };
  } catch (error) {
    console.error("copyPreviousMonthBudgetsAction error:", error);
    return {
      success: false,
      message: "Failed to copy budgets from previous month.",
    };
  }
}
