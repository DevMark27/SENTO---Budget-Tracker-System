import { WeekStart } from "@/generated/prisma/client";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import type { DateFormatOption, UserSettingsDTO } from "@/types/sento";

const DEFAULT_SETTINGS: UserSettingsDTO = {
  id: DEFAULT_USER_ID,
  name: "Personal",
  email: null,
  currency: "PHP",
  currencySymbol: "₱",
  timezone: "Asia/Manila",
  dateFormat: "MMM d, yyyy",
  weekStartsOn: "MONDAY",
  budgetWarningThreshold: 75,
};

function normalizeDateFormat(value: string): DateFormatOption {
  if (
    value === "MMM d, yyyy" ||
    value === "yyyy-MM-dd" ||
    value === "dd/MM/yyyy" ||
    value === "MM/dd/yyyy"
  ) {
    return value;
  }
  return "MMM d, yyyy";
}

export async function getUserSettings(): Promise<UserSettingsDTO> {
  if (!isDatabaseConfigured()) {
    return DEFAULT_SETTINGS;
  }

  try {
    const prisma = getPrisma();
    const user = await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      update: {},
      create: {
        id: DEFAULT_USER_ID,
        name: "Personal",
        currency: "PHP",
        currencySymbol: "₱",
        timezone: "Asia/Manila",
        dateFormat: "MMM d, yyyy",
        weekStartsOn: WeekStart.MONDAY,
        budgetWarningThreshold: 75,
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      currency: user.currency,
      currencySymbol: user.currencySymbol,
      timezone: user.timezone,
      dateFormat: normalizeDateFormat(user.dateFormat),
      weekStartsOn: user.weekStartsOn,
      budgetWarningThreshold: user.budgetWarningThreshold,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getDatabaseHealth(): Promise<{
  connected: boolean;
  errorMessage?: string;
  counts: {
    transactions: number;
    expenseCategories: number;
    incomeCategories: number;
    budgets: number;
  };
}> {
  if (!isDatabaseConfigured()) {
    return {
      connected: false,
      errorMessage: "DATABASE_URL is not configured.",
      counts: {
        transactions: 0,
        expenseCategories: 0,
        incomeCategories: 0,
        budgets: 0,
      },
    };
  }

  try {
    const prisma = getPrisma();
    const [transactions, expenseCategories, incomeCategories, budgets] =
      await Promise.all([
        prisma.transaction.count(),
        prisma.category.count({ where: { type: "EXPENSE", isActive: true } }),
        prisma.category.count({ where: { type: "INCOME", isActive: true } }),
        prisma.budget.count(),
      ]);

    return {
      connected: true,
      counts: {
        transactions,
        expenseCategories,
        incomeCategories,
        budgets,
      },
    };
  } catch (error) {
    return {
      connected: false,
      errorMessage:
        error instanceof Error
          ? error.message
          : "Unable to connect to PostgreSQL.",
      counts: {
        transactions: 0,
        expenseCategories: 0,
        incomeCategories: 0,
        budgets: 0,
      },
    };
  }
}
