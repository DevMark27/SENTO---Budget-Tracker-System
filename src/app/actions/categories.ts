"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { getPrisma } from "@/lib/prisma";
import {
  categorySchema,
  type CategoryFormInput,
} from "@/lib/validations/category";
import type { ActionResult } from "@/types/sento";

function revalidateCategoryRoutes() {
  revalidatePath("/", "layout");
  revalidatePath("/categories");
  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/income");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
  revalidatePath("/budgets");
}

export async function createCategoryAction(
  input: CategoryFormInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the category details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();
    const duplicate = await prisma.category.findFirst({
      where: {
        name: { equals: data.name, mode: "insensitive" },
        type: data.type,
      },
    });

    if (duplicate) {
      return {
        success: false,
        message: `A ${data.type.toLowerCase()} category named "${duplicate.name}" already exists.`,
        fieldErrors: {
          name: ["Category name already exists for this type."],
        },
      };
    }

    const created = await prisma.category.create({
      data: {
        name: data.name,
        type: data.type,
        icon: data.icon,
        color: data.color,
        isDefault: false,
        isActive: true,
        userId: DEFAULT_USER_ID,
      },
      select: { id: true },
    });

    revalidateCategoryRoutes();

    return {
      success: true,
      message: `Category "${data.name}" created.`,
      data: { id: created.id },
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        success: false,
        message: "A category with this name already exists.",
        fieldErrors: { name: ["Duplicate category name."] },
      };
    }
    console.error("createCategoryAction error:", error);
    return {
      success: false,
      message: "Failed to create category.",
    };
  }
}

export async function updateCategoryAction(
  id: string,
  input: CategoryFormInput
): Promise<ActionResult> {
  if (!id) {
    return { success: false, message: "Invalid category ID." };
  }

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the category details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();
    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { transactions: true, budgets: true } },
      },
    });

    if (!existing) {
      return { success: false, message: "Category not found." };
    }

    // Prevent switching category type if it already has linked transactions or budgets
    if (
      existing.type !== data.type &&
      (existing._count.transactions > 0 || existing._count.budgets > 0)
    ) {
      return {
        success: false,
        message:
          "Cannot change category type while transactions or budgets are linked to it.",
        fieldErrors: {
          type: ["Category type cannot be changed while in use."],
        },
      };
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        id: { not: id },
        name: { equals: data.name, mode: "insensitive" },
        type: data.type,
      },
    });

    if (duplicate) {
      return {
        success: false,
        message: `Another ${data.type.toLowerCase()} category named "${duplicate.name}" already exists.`,
        fieldErrors: { name: ["Category name already exists."] },
      };
    }

    await prisma.category.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        icon: data.icon,
        color: data.color,
      },
    });

    revalidateCategoryRoutes();

    return {
      success: true,
      message: `Category "${data.name}" updated.`,
    };
  } catch (error) {
    console.error("updateCategoryAction error:", error);
    return {
      success: false,
      message: "Failed to update category.",
    };
  }
}

export async function toggleCategoryActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  if (!id) {
    return { success: false, message: "Invalid category ID." };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.category.findUnique({
      where: { id },
    });

    if (!existing) {
      return { success: false, message: "Category not found." };
    }

    if (!isActive) {
      // Ensure at least one active category remains for this transaction type
      const activeCount = await prisma.category.count({
        where: { type: existing.type, isActive: true },
      });
      if (activeCount <= 1) {
        return {
          success: false,
          message: `At least one active ${existing.type.toLowerCase()} category is required.`,
        };
      }
    }

    await prisma.category.update({
      where: { id },
      data: { isActive },
    });

    revalidateCategoryRoutes();

    return {
      success: true,
      message: isActive
        ? `"${existing.name}" reactivated.`
        : `"${existing.name}" deactivated. Historical transactions remain intact.`,
    };
  } catch (error) {
    console.error("toggleCategoryActiveAction error:", error);
    return {
      success: false,
      message: "Failed to update category status.",
    };
  }
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  if (!id) {
    return { success: false, message: "Invalid category ID." };
  }

  try {
    const prisma = getPrisma();
    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: { select: { transactions: true, budgets: true } },
      },
    });

    if (!existing) {
      return { success: false, message: "Category not found." };
    }

    if (existing._count.transactions > 0 || existing._count.budgets > 0) {
      return {
        success: false,
        message: `"${existing.name}" is referenced by ${existing._count.transactions} transaction(s) and ${existing._count.budgets} budget(s). Deactivate it instead to preserve history.`,
      };
    }

    const activeCount = await prisma.category.count({
      where: { type: existing.type, isActive: true },
    });
    if (existing.isActive && activeCount <= 1) {
      return {
        success: false,
        message: `At least one active ${existing.type.toLowerCase()} category must remain.`,
      };
    }

    await prisma.category.delete({ where: { id } });
    revalidateCategoryRoutes();

    return {
      success: true,
      message: `Category "${existing.name}" deleted.`,
    };
  } catch (error) {
    console.error("deleteCategoryAction error:", error);
    return {
      success: false,
      message: "Failed to delete category.",
    };
  }
}
