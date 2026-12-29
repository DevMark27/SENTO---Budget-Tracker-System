import {
  calculateBudgetProgress,
  fromCentavos,
  toCentavos,
} from "@/lib/calculations/finance";
import {
  formatMonthYear,
  getMonthRange,
  parseManilaDateEnd,
  parseManilaDateStart,
} from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { getUserSettings } from "@/lib/services/settings";
import type { BudgetItemDTO, BudgetOverviewDTO } from "@/types/sento";

export async function getBudgetsOverview(
  year: number,
  month: number
): Promise<BudgetOverviewDTO> {
  const prisma = getPrisma();
  const settings = await getUserSettings();
  const { startDateStr, endDateStr } = getMonthRange(year, month);

  const [budgets, groupedExpenses] = await Promise.all([
    prisma.budget.findMany({
      where: { year, month },
      include: { category: true },
      orderBy: { category: { name: "asc" } },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        type: "EXPENSE",
        date: {
          gte: parseManilaDateStart(startDateStr),
          lte: parseManilaDateEnd(endDateStr),
        },
      },
      _sum: { amount: true },
    }),
  ]);

  const spentByCategory = new Map<string, number>();
  let totalMonthlyExpensesCentavos = 0;

  for (const row of groupedExpenses) {
    const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
    totalMonthlyExpensesCentavos += cents;
    spentByCategory.set(row.categoryId, cents);
  }

  let totalBudgetedCentavos = 0;
  let totalSpentInBudgetedCentavos = 0;
  let exceededCount = 0;
  let warningCount = 0;

  const items: BudgetItemDTO[] = budgets.map((b) => {
    const limitCentavos = toCentavos(b.amount);
    const spentCentavos = spentByCategory.get(b.categoryId) ?? 0;

    totalBudgetedCentavos += limitCentavos;
    totalSpentInBudgetedCentavos += spentCentavos;

    const progress = calculateBudgetProgress(
      limitCentavos,
      spentCentavos,
      settings.budgetWarningThreshold
    );

    if (progress.status === "exceeded") exceededCount += 1;
    else if (progress.status === "warning") warningCount += 1;

    return {
      id: b.id,
      categoryId: b.categoryId,
      categoryName: b.category.name,
      categoryIcon: b.category.icon,
      categoryColor: b.category.color,
      categoryIsActive: b.category.isActive,
      month: b.month,
      year: b.year,
      ...progress,
    };
  });

  // Sort by highest consumption percentage first so alerts are immediately visible
  items.sort((a, b) => b.percentConsumed - a.percentConsumed);

  const overallPercentConsumed =
    totalBudgetedCentavos > 0
      ? Number(
          ((totalSpentInBudgetedCentavos / totalBudgetedCentavos) * 100).toFixed(
            1
          )
        )
      : 0;

  return {
    month,
    year,
    monthLabel: formatMonthYear(year, month),
    warningThreshold: settings.budgetWarningThreshold,
    totalBudgeted: fromCentavos(totalBudgetedCentavos),
    totalSpentInBudgeted: fromCentavos(totalSpentInBudgetedCentavos),
    totalMonthlyExpenses: fromCentavos(totalMonthlyExpensesCentavos),
    totalRemaining: fromCentavos(
      totalBudgetedCentavos - totalSpentInBudgetedCentavos
    ),
    overallPercentConsumed,
    exceededCount,
    warningCount,
    items,
  };
}
