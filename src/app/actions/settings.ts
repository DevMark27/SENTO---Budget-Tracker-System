"use server";

import { revalidatePath } from "next/cache";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { getPrisma } from "@/lib/prisma";
import {
  settingsSchema,
  type SettingsFormInput,
} from "@/lib/validations/settings";
import type { ActionResult } from "@/types/sento";

export async function updateSettingsAction(
  input: SettingsFormInput
): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review your settings.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  try {
    const prisma = getPrisma();

    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      update: {
        name: data.name,
        dateFormat: data.dateFormat,
        weekStartsOn: data.weekStartsOn,
        budgetWarningThreshold: data.budgetWarningThreshold,
      },
      create: {
        id: DEFAULT_USER_ID,
        name: data.name,
        currency: "PHP",
        currencySymbol: "₱",
        timezone: "Asia/Manila",
        dateFormat: data.dateFormat,
        weekStartsOn: data.weekStartsOn,
        budgetWarningThreshold: data.budgetWarningThreshold,
      },
    });

    revalidatePath("/", "layout");
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/analytics");
    revalidatePath("/budgets");
    revalidatePath("/transactions");
    revalidatePath("/expenses");
    revalidatePath("/income");

    return {
      success: true,
      message: "Settings saved successfully.",
    };
  } catch (error) {
    console.error("updateSettingsAction error:", error);
    return {
      success: false,
      message: "Failed to save settings.",
    };
  }
}
