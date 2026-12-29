import {
  calculateBudgetProgress,
  calculateFinancialTotalsFromGroups,
  toCentavos,
} from "@/lib/calculations/finance";
import {
  formatMonthYear,
  formatPHP,
  getManilaNowParts,
  getMonthRange,
  parseManilaDateEnd,
  parseManilaDateStart,
} from "@/lib/format";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getUserSettings } from "@/lib/services/settings";

export interface NotificationItemDTO {
  id: string;
  severity: "danger" | "warning" | "info";
  title: string;
  description: string;
  href: string;
  badge: string;
}

export async function getFinancialNotifications(): Promise<
  NotificationItemDTO[]
> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    const prisma = getPrisma();
    const settings = await getUserSettings();
    const now = getManilaNowParts();
    const { startDateStr, endDateStr } = getMonthRange(now.year, now.month);
    const monthLabel = formatMonthYear(now.year, now.month);
    const dateRange = {
      gte: parseManilaDateStart(startDateStr),
      lte: parseManilaDateEnd(endDateStr),
    };

    const [typeGroups, expenseByCategory, monthBudgets] = await Promise.all([
      prisma.transaction.groupBy({
        by: ["type"],
        where: { date: dateRange },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { type: "EXPENSE", date: dateRange },
        _sum: { amount: true },
      }),
      prisma.budget.findMany({
        where: { year: now.year, month: now.month },
        include: { category: true },
      }),
    ]);

    const notifications: NotificationItemDTO[] = [];

    // 1. Check budget exceeded & warning alerts
    const spentByCategory = new Map<string, number>();
    for (const row of expenseByCategory) {
      spentByCategory.set(
        row.categoryId,
        row._sum.amount ? toCentavos(row._sum.amount) : 0
      );
    }

    for (const budget of monthBudgets) {
      const limitCents = toCentavos(budget.amount);
      const spentCents = spentByCategory.get(budget.categoryId) ?? 0;
      const progress = calculateBudgetProgress(
        limitCents,
        spentCents,
        settings.budgetWarningThreshold
      );

      if (progress.status === "exceeded") {
        notifications.push({
          id: `budget-exceeded-${budget.id}-${spentCents}`,
          severity: "danger",
          title: `${budget.category.name} budget exceeded`,
          description: `Spent ${formatPHP(progress.spent)} of ${formatPHP(
            progress.limit
          )} (${progress.percentConsumed}%) in ${monthLabel}.`,
          href: "/budgets",
          badge: `${progress.percentConsumed}%`,
        });
      } else if (progress.status === "warning") {
        notifications.push({
          id: `budget-warning-${budget.id}-${spentCents}`,
          severity: "warning",
          title: `${budget.category.name} nearing limit`,
          description: `${progress.percentConsumed}% consumed (${formatPHP(
            progress.remaining
          )} remaining) for ${monthLabel}.`,
          href: "/budgets",
          badge: `${progress.percentConsumed}%`,
        });
      }
    }

    // 2. Check monthly overspending (expenses > income)
    const totals = calculateFinancialTotalsFromGroups(typeGroups);
    if (totals.status === "negative") {
      notifications.push({
        id: `overspending-${now.year}-${now.month}-${totals.netBalanceCentavos}`,
        severity: "warning",
        title: "Expenses exceed income this month",
        description: `Spending is ${formatPHP(
          Math.abs(totals.netBalance)
        )} higher than recorded income in ${monthLabel}.`,
        href: "/analytics?period=monthly",
        badge: "Overspending",
      });
    }

    return notifications;
  } catch {
    return [];
  }
}
