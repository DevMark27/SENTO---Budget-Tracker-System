import type {
  BudgetStatus,
  CategoryBreakdownItem,
  FinancialStatus,
  PeriodComparisonDTO,
  TransactionType,
} from "@/types/sento";

/**
 * Exact centavo integer arithmetic derived from Decimal strings.
 * Prevents IEEE-754 floating-point drift in monetary calculations.
 */
export function toCentavos(
  value: string | number | { toString(): string }
): number {
  const raw = typeof value === "number" ? value.toFixed(2) : value.toString().trim();
  const negative = raw.startsWith("-");
  const normalized = negative ? raw.slice(1) : raw;
  const [wholePart = "0", fracPart = ""] = normalized.split(".");
  const whole = Number.parseInt(wholePart || "0", 10);
  const fracPadded = (fracPart + "00").slice(0, 2);
  const cents = Number.parseInt(fracPadded, 10);
  if (!Number.isFinite(whole) || !Number.isFinite(cents)) {
    return 0;
  }
  const total = whole * 100 + cents;
  return negative ? -total : total;
}

export function fromCentavos(centavos: number): number {
  return Number((centavos / 100).toFixed(2));
}

export function centavosToDecimalString(centavos: number): string {
  const negative = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${negative ? "-" : ""}${whole}.${frac}`;
}

export interface CalcTransactionInput {
  type: TransactionType;
  amount: string | number | { toString(): string };
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
}

export interface FinancialTotalsResult {
  totalIncomeCentavos: number;
  totalExpensesCentavos: number;
  netBalanceCentavos: number;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  expenseRatio: number | null;
  status: FinancialStatus;
  statusMessage: string;
}

export function calculateFinancialTotals(
  transactions: ReadonlyArray<{
    type: TransactionType;
    amount: string | number | { toString(): string };
  }>
): FinancialTotalsResult {
  let totalIncomeCentavos = 0;
  let totalExpensesCentavos = 0;

  for (const tx of transactions) {
    const cents = toCentavos(tx.amount);
    if (tx.type === "INCOME") {
      totalIncomeCentavos += cents;
    } else {
      totalExpensesCentavos += cents;
    }
  }

  const netBalanceCentavos = totalIncomeCentavos - totalExpensesCentavos;

  // Division-by-zero safe Expense Ratio
  const expenseRatio =
    totalIncomeCentavos > 0
      ? Number(((totalExpensesCentavos / totalIncomeCentavos) * 100).toFixed(1))
      : null;

  let status: FinancialStatus;
  let statusMessage: string;

  if (transactions.length === 0 || (totalIncomeCentavos === 0 && totalExpensesCentavos === 0)) {
    status = "neutral";
    statusMessage = "No income or expense records available for this period.";
  } else if (netBalanceCentavos > 0) {
    status = "positive";
    statusMessage = "Your income is higher than your expenses.";
  } else if (netBalanceCentavos < 0) {
    status = "negative";
    statusMessage = "Your expenses are higher than your income.";
  } else {
    status = "balanced";
    statusMessage = "Your income and expenses are equal for this period.";
  }

  return {
    totalIncomeCentavos,
    totalExpensesCentavos,
    netBalanceCentavos,
    totalIncome: fromCentavos(totalIncomeCentavos),
    totalExpenses: fromCentavos(totalExpensesCentavos),
    netBalance: fromCentavos(netBalanceCentavos),
    expenseRatio,
    status,
    statusMessage,
  };
}

export interface TypeAggregateRow {
  type: TransactionType;
  _sum: { amount: { toString(): string } | null };
  _count?: { _all: number };
}

export function calculateFinancialTotalsFromGroups(
  groups: ReadonlyArray<TypeAggregateRow>
): FinancialTotalsResult & { count: number } {
  let totalIncomeCentavos = 0;
  let totalExpensesCentavos = 0;
  let count = 0;

  for (const row of groups) {
    const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
    const rowCount = row._count?._all ?? (cents > 0 ? 1 : 0);
    count += rowCount;
    if (row.type === "INCOME") {
      totalIncomeCentavos += cents;
    } else {
      totalExpensesCentavos += cents;
    }
  }

  const netBalanceCentavos = totalIncomeCentavos - totalExpensesCentavos;
  const expenseRatio =
    totalIncomeCentavos > 0
      ? Number(((totalExpensesCentavos / totalIncomeCentavos) * 100).toFixed(1))
      : null;

  let status: FinancialStatus;
  let statusMessage: string;

  if (count === 0 || (totalIncomeCentavos === 0 && totalExpensesCentavos === 0)) {
    status = "neutral";
    statusMessage = "No income or expense records available for this period.";
  } else if (netBalanceCentavos > 0) {
    status = "positive";
    statusMessage = "Your income is higher than your expenses.";
  } else if (netBalanceCentavos < 0) {
    status = "negative";
    statusMessage = "Your expenses are higher than your income.";
  } else {
    status = "balanced";
    statusMessage = "Your income and expenses are equal for this period.";
  }

  return {
    totalIncomeCentavos,
    totalExpensesCentavos,
    netBalanceCentavos,
    totalIncome: fromCentavos(totalIncomeCentavos),
    totalExpenses: fromCentavos(totalExpensesCentavos),
    netBalance: fromCentavos(netBalanceCentavos),
    expenseRatio,
    status,
    statusMessage,
    count,
  };
}

export function calculatePeriodComparison(
  currentCentavos: number,
  previousCentavos: number,
  hasPreviousTransactions: boolean
): PeriodComparisonDTO {
  const deltaCentavos = currentCentavos - previousCentavos;
  const hasPreviousData = hasPreviousTransactions && previousCentavos !== 0;

  let percentChange: number | null = null;
  if (previousCentavos !== 0) {
    percentChange = Number(
      ((deltaCentavos / Math.abs(previousCentavos)) * 100).toFixed(1)
    );
  }

  return {
    previousAmount: fromCentavos(previousCentavos),
    deltaAmount: fromCentavos(deltaCentavos),
    percentChange,
    hasPreviousData,
  };
}

export function calculateCategoryBreakdown(
  transactions: ReadonlyArray<CalcTransactionInput>,
  targetType: TransactionType = "EXPENSE"
): CategoryBreakdownItem[] {
  const filtered = transactions.filter((t) => t.type === targetType);
  const grouped = new Map<
    string,
    {
      categoryId: string;
      name: string;
      icon: string;
      color: string;
      centavos: number;
      transactionCount: number;
    }
  >();

  let totalCentavos = 0;

  for (const tx of filtered) {
    const cents = toCentavos(tx.amount);
    totalCentavos += cents;
    const existing = grouped.get(tx.categoryId);
    if (existing) {
      existing.centavos += cents;
      existing.transactionCount += 1;
    } else {
      grouped.set(tx.categoryId, {
        categoryId: tx.categoryId,
        name: tx.categoryName,
        icon: tx.categoryIcon,
        color: tx.categoryColor,
        centavos: cents,
        transactionCount: 1,
      });
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => b.centavos - a.centavos)
    .map((item) => ({
      categoryId: item.categoryId,
      name: item.name,
      icon: item.icon,
      color: item.color,
      total: fromCentavos(item.centavos),
      percentage:
        totalCentavos > 0
          ? Number(((item.centavos / totalCentavos) * 100).toFixed(1))
          : 0,
      transactionCount: item.transactionCount,
    }));
}

export function calculateBudgetProgress(
  limitCentavos: number,
  spentCentavos: number,
  warningThreshold: number = 75
): {
  limit: number;
  spent: number;
  remaining: number;
  percentConsumed: number;
  status: BudgetStatus;
} {
  const remainingCentavos = limitCentavos - spentCentavos;
  const percentConsumed =
    limitCentavos > 0
      ? Number(((spentCentavos / limitCentavos) * 100).toFixed(1))
      : 0;

  let status: BudgetStatus = "normal";
  if (percentConsumed >= 100) {
    status = "exceeded";
  } else if (percentConsumed >= warningThreshold) {
    status = "warning";
  }

  return {
    limit: fromCentavos(limitCentavos),
    spent: fromCentavos(spentCentavos),
    remaining: fromCentavos(remainingCentavos),
    percentConsumed,
    status,
  };
}
