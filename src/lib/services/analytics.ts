import {
  calculateFinancialTotalsFromGroups,
  calculatePeriodComparison,
  fromCentavos,
  toCentavos,
} from "@/lib/calculations/finance";
import {
  addDaysToDateString,
  diffDaysInclusive,
  enumerateDateStrings,
  formatDateRangeLabel,
  formatDateString,
  formatMonthYear,
  formatShortMonthYear,
  getManilaDateString,
  getManilaNowParts,
  getMonthRange,
  getPreviousMonth,
  getWeekRange,
  isValidDateString,
  parseManilaDateEnd,
  parseManilaDateStart,
} from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import { getUserSettings } from "@/lib/services/settings";
import { serializeTransaction } from "@/lib/services/transactions";
import type {
  AnalyticsPeriod,
  AnalyticsReportDTO,
  CategoryBreakdownItem,
  ChartSeriesPoint,
  DashboardDataDTO,
  DashboardPeriod,
  TransactionType,
} from "@/types/sento";

const ANALYTICS_TRANSACTIONS_LIMIT = 50;

interface DateGroupRow {
  type: TransactionType;
  date: Date;
  _sum: { amount: { toString(): string } | null };
}

interface CategoryGroupRow {
  categoryId: string;
  type?: TransactionType;
  _sum: { amount: { toString(): string } | null };
  _count: { _all: number };
}

interface CategoryMeta {
  id: string;
  name: string;
  icon: string;
  color: string;
}

function buildCategoryBreakdownFromGroups(
  groups: ReadonlyArray<CategoryGroupRow>,
  categoryMap: ReadonlyMap<string, CategoryMeta>,
  targetType?: TransactionType
): CategoryBreakdownItem[] {
  const filtered = targetType
    ? groups.filter((g) => g.type === targetType)
    : groups;

  let totalCentavos = 0;
  const rows = filtered
    .map((g) => {
      const centavos = g._sum.amount ? toCentavos(g._sum.amount) : 0;
      totalCentavos += centavos;
      const meta = categoryMap.get(g.categoryId);
      return {
        categoryId: g.categoryId,
        name: meta?.name ?? "Uncategorized",
        icon: meta?.icon ?? "tag",
        color: meta?.color ?? "#64748B",
        centavos,
        transactionCount: g._count._all,
      };
    })
    .filter((r) => r.centavos > 0)
    .sort((a, b) => b.centavos - a.centavos);

  return rows.map((item) => ({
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

function buildDailySeriesFromGroups(
  startDateStr: string,
  endDateStr: string,
  dateGroups: ReadonlyArray<DateGroupRow>,
  labelStyle: "short" | "weekdayShort" = "short"
): ChartSeriesPoint[] {
  const days = enumerateDateStrings(startDateStr, endDateStr);
  const buckets = new Map<string, { income: number; expenses: number }>();

  for (const day of days) {
    buckets.set(day, { income: 0, expenses: 0 });
  }

  for (const row of dateGroups) {
    const key = getManilaDateString(row.date);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
    if (row.type === "INCOME") {
      bucket.income += cents;
    } else {
      bucket.expenses += cents;
    }
  }

  return days.map((day) => {
    const bucket = buckets.get(day) ?? { income: 0, expenses: 0 };
    return {
      key: day,
      label: formatDateString(day, labelStyle),
      fullLabel: formatDateString(day, "MMM d, yyyy"),
      income: fromCentavos(bucket.income),
      expenses: fromCentavos(bucket.expenses),
      net: fromCentavos(bucket.income - bucket.expenses),
    };
  });
}

function buildMonthlySeriesFromGroups(
  endYear: number,
  endMonth: number,
  monthCount: number,
  dateGroups: ReadonlyArray<DateGroupRow>
): ChartSeriesPoint[] {
  const months: Array<{ year: number; month: number; key: string }> = [];
  let y = endYear;
  let m = endMonth;

  for (let i = 0; i < monthCount; i++) {
    months.unshift({
      year: y,
      month: m,
      key: `${y}-${String(m).padStart(2, "0")}`,
    });
    const prev = getPreviousMonth(y, m);
    y = prev.year;
    m = prev.month;
  }

  const buckets = new Map<string, { income: number; expenses: number }>();
  for (const entry of months) {
    buckets.set(entry.key, { income: 0, expenses: 0 });
  }

  for (const row of dateGroups) {
    const key = getManilaDateString(row.date).slice(0, 7);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
    if (row.type === "INCOME") {
      bucket.income += cents;
    } else {
      bucket.expenses += cents;
    }
  }

  return months.map((entry) => {
    const bucket = buckets.get(entry.key) ?? { income: 0, expenses: 0 };
    return {
      key: entry.key,
      label: formatShortMonthYear(entry.year, entry.month),
      fullLabel: formatMonthYear(entry.year, entry.month),
      income: fromCentavos(bucket.income),
      expenses: fromCentavos(bucket.expenses),
      net: fromCentavos(bucket.income - bucket.expenses),
    };
  });
}

export async function getDashboardData(
  period: DashboardPeriod = "monthly"
): Promise<DashboardDataDTO> {
  const prisma = getPrisma();
  const settings = await getUserSettings();
  const nowParts = getManilaNowParts();

  let startDateStr: string;
  let endDateStr: string;
  let prevStartDateStr: string;
  let prevEndDateStr: string;
  let periodLabel: string;
  let previousPeriodLabel: string;

  if (period === "daily") {
    startDateStr = nowParts.dateStr;
    endDateStr = nowParts.dateStr;
    prevStartDateStr = addDaysToDateString(nowParts.dateStr, -1);
    prevEndDateStr = prevStartDateStr;
    periodLabel = `Today (${formatDateString(nowParts.dateStr, "MMM d, yyyy")})`;
    previousPeriodLabel = "yesterday";
  } else if (period === "weekly") {
    const weekRange = getWeekRange(nowParts.dateStr, settings.weekStartsOn);
    startDateStr = weekRange.startDateStr;
    endDateStr = weekRange.endDateStr;
    prevStartDateStr = addDaysToDateString(startDateStr, -7);
    prevEndDateStr = addDaysToDateString(endDateStr, -7);
    periodLabel = `This Week (${formatDateRangeLabel(startDateStr, endDateStr)})`;
    previousPeriodLabel = "last week";
  } else {
    const monthRange = getMonthRange(nowParts.year, nowParts.month);
    const prevMonth = getPreviousMonth(nowParts.year, nowParts.month);
    const prevMonthRange = getMonthRange(prevMonth.year, prevMonth.month);
    startDateStr = monthRange.startDateStr;
    endDateStr = monthRange.endDateStr;
    prevStartDateStr = prevMonthRange.startDateStr;
    prevEndDateStr = prevMonthRange.endDateStr;
    periodLabel = formatMonthYear(nowParts.year, nowParts.month);
    previousPeriodLabel = formatShortMonthYear(prevMonth.year, prevMonth.month);
  }

  let chartStartStr = startDateStr;
  let chartEndStr = endDateStr;
  if (period === "daily") {
    chartStartStr = addDaysToDateString(nowParts.dateStr, -6);
    chartEndStr = nowParts.dateStr;
  } else if (period === "monthly") {
    let sy = nowParts.year;
    let sm = nowParts.month;
    for (let i = 0; i < 5; i++) {
      const p = getPreviousMonth(sy, sm);
      sy = p.year;
      sm = p.month;
    }
    chartStartStr = getMonthRange(sy, sm).startDateStr;
    chartEndStr = endDateStr;
  }

  const currentRange = {
    gte: parseManilaDateStart(startDateStr),
    lte: parseManilaDateEnd(endDateStr),
  };
  const prevRange = {
    gte: parseManilaDateStart(prevStartDateStr),
    lte: parseManilaDateEnd(prevEndDateStr),
  };
  const chartRange = {
    gte: parseManilaDateStart(chartStartStr),
    lte: parseManilaDateEnd(chartEndStr),
  };

  // All aggregations executed in PostgreSQL via groupBy — O(categories + days), never O(all transactions)
  const [
    currentTypeGroups,
    previousTypeGroups,
    allTimeTypeGroups,
    expenseCategoryGroups,
    chartDateGroups,
    categories,
    recentTransactions,
  ] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { date: currentRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: { date: prevRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { type: "EXPENSE", date: currentRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type", "date"],
      where: { date: chartRange },
      _sum: { amount: true },
    }),
    prisma.category.findMany({
      select: { id: true, name: true, icon: true, color: true },
    }),
    prisma.transaction.findMany({
      include: { category: true },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 8,
    }),
  ]);

  const currentTotals = calculateFinancialTotalsFromGroups(currentTypeGroups);
  const previousTotals = calculateFinancialTotalsFromGroups(previousTypeGroups);
  const allTimeTotals = calculateFinancialTotalsFromGroups(allTimeTypeGroups);

  const hasPrevious = previousTotals.count > 0;
  const incomeComparison = calculatePeriodComparison(
    currentTotals.totalIncomeCentavos,
    previousTotals.totalIncomeCentavos,
    hasPrevious
  );
  const expenseComparison = calculatePeriodComparison(
    currentTotals.totalExpensesCentavos,
    previousTotals.totalExpensesCentavos,
    hasPrevious
  );
  const netComparison = calculatePeriodComparison(
    currentTotals.netBalanceCentavos,
    previousTotals.netBalanceCentavos,
    hasPrevious
  );

  let chartSeries: ChartSeriesPoint[];
  if (period === "daily") {
    chartSeries = buildDailySeriesFromGroups(
      chartStartStr,
      chartEndStr,
      chartDateGroups,
      "weekdayShort"
    );
  } else if (period === "weekly") {
    chartSeries = buildDailySeriesFromGroups(
      startDateStr,
      endDateStr,
      chartDateGroups,
      "weekdayShort"
    );
  } else {
    chartSeries = buildMonthlySeriesFromGroups(
      nowParts.year,
      nowParts.month,
      6,
      chartDateGroups
    );
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const categoryBreakdown = buildCategoryBreakdownFromGroups(
    expenseCategoryGroups,
    categoryMap
  );

  return {
    period,
    periodLabel,
    previousPeriodLabel,
    startDate: startDateStr,
    endDate: endDateStr,
    totalIncome: currentTotals.totalIncome,
    totalExpenses: currentTotals.totalExpenses,
    periodNetBalance: currentTotals.netBalance,
    allTimeNetBalance: allTimeTotals.netBalance,
    allTimeIncome: allTimeTotals.totalIncome,
    allTimeExpenses: allTimeTotals.totalExpenses,
    expenseRatio: currentTotals.expenseRatio,
    status: currentTotals.status,
    statusMessage: currentTotals.statusMessage,
    incomeComparison,
    expenseComparison,
    netComparison,
    chartSeries,
    categoryBreakdown,
    recentTransactions: recentTransactions.map(serializeTransaction),
    transactionCount: currentTotals.count,
  };
}

export async function getAnalyticsReport(params: {
  period?: AnalyticsPeriod;
  date?: string;
  month?: string; // YYYY-MM
  startDate?: string;
  endDate?: string;
}): Promise<AnalyticsReportDTO> {
  const prisma = getPrisma();
  const settings = await getUserSettings();
  const nowParts = getManilaNowParts();

  const period: AnalyticsPeriod =
    params.period === "daily" ||
    params.period === "weekly" ||
    params.period === "monthly" ||
    params.period === "custom"
      ? params.period
      : "monthly";

  let startDateStr: string;
  let endDateStr: string;
  let prevStartDateStr: string;
  let prevEndDateStr: string;
  let periodLabel: string;
  let previousPeriodLabel: string;

  if (period === "daily") {
    const refDate = isValidDateString(params.date)
      ? params.date
      : nowParts.dateStr;
    startDateStr = refDate;
    endDateStr = refDate;
    prevStartDateStr = addDaysToDateString(refDate, -1);
    prevEndDateStr = prevStartDateStr;
    periodLabel = formatDateString(refDate, "long");
    previousPeriodLabel = formatDateString(prevStartDateStr, "MMM d, yyyy");
  } else if (period === "weekly") {
    const refDate = isValidDateString(params.date)
      ? params.date
      : nowParts.dateStr;
    const range = getWeekRange(refDate, settings.weekStartsOn);
    startDateStr = range.startDateStr;
    endDateStr = range.endDateStr;
    prevStartDateStr = addDaysToDateString(startDateStr, -7);
    prevEndDateStr = addDaysToDateString(endDateStr, -7);
    periodLabel = formatDateRangeLabel(startDateStr, endDateStr);
    previousPeriodLabel = formatDateRangeLabel(prevStartDateStr, prevEndDateStr);
  } else if (period === "custom") {
    let customStart = isValidDateString(params.startDate)
      ? params.startDate
      : getMonthRange(nowParts.year, nowParts.month).startDateStr;
    let customEnd = isValidDateString(params.endDate)
      ? params.endDate
      : nowParts.dateStr;
    if (customStart > customEnd) {
      [customStart, customEnd] = [customEnd, customStart];
    }
    startDateStr = customStart;
    endDateStr = customEnd;
    const spanDays = diffDaysInclusive(startDateStr, endDateStr);
    prevEndDateStr = addDaysToDateString(startDateStr, -1);
    prevStartDateStr = addDaysToDateString(prevEndDateStr, -(spanDays - 1));
    periodLabel = formatDateRangeLabel(startDateStr, endDateStr);
    previousPeriodLabel = formatDateRangeLabel(prevStartDateStr, prevEndDateStr);
  } else {
    let targetYear = nowParts.year;
    let targetMonth = nowParts.month;
    if (params.month && /^\d{4}-\d{2}$/.test(params.month)) {
      const [y, m] = params.month.split("-").map(Number);
      if (y >= 2020 && y <= 2100 && m >= 1 && m <= 12) {
        targetYear = y;
        targetMonth = m;
      }
    }
    const range = getMonthRange(targetYear, targetMonth);
    const prev = getPreviousMonth(targetYear, targetMonth);
    const prevRange = getMonthRange(prev.year, prev.month);
    startDateStr = range.startDateStr;
    endDateStr = range.endDateStr;
    prevStartDateStr = prevRange.startDateStr;
    prevEndDateStr = prevRange.endDateStr;
    periodLabel = formatMonthYear(targetYear, targetMonth);
    previousPeriodLabel = formatMonthYear(prev.year, prev.month);
  }

  const currentRange = {
    gte: parseManilaDateStart(startDateStr),
    lte: parseManilaDateEnd(endDateStr),
  };
  const prevRange = {
    gte: parseManilaDateStart(prevStartDateStr),
    lte: parseManilaDateEnd(prevEndDateStr),
  };

  const chartStartStr =
    period === "daily" ? addDaysToDateString(startDateStr, -6) : startDateStr;
  const chartEndStr = endDateStr;
  const chartRange = {
    gte: parseManilaDateStart(chartStartStr),
    lte: parseManilaDateEnd(chartEndStr),
  };

  const [
    currentTypeGroups,
    previousTypeGroups,
    categoryGroups,
    periodDateGroups,
    chartDateGroups,
    categories,
    largestExpenseRow,
    cappedTransactions,
  ] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { date: currentRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: { date: prevRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type", "categoryId"],
      where: { date: currentRange },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.groupBy({
      by: ["type", "date"],
      where: { date: currentRange },
      _sum: { amount: true },
    }),
    period === "daily"
      ? prisma.transaction.groupBy({
          by: ["type", "date"],
          where: { date: chartRange },
          _sum: { amount: true },
        })
      : Promise.resolve(null),
    prisma.category.findMany({
      select: { id: true, name: true, icon: true, color: true },
    }),
    prisma.transaction.findFirst({
      where: { type: "EXPENSE", date: currentRange },
      orderBy: [{ amount: "desc" }, { date: "desc" }],
      include: { category: { select: { name: true } } },
    }),
    prisma.transaction.findMany({
      where: { date: currentRange },
      include: { category: true },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: ANALYTICS_TRANSACTIONS_LIMIT,
    }),
  ]);

  const currentTotals = calculateFinancialTotalsFromGroups(currentTypeGroups);
  const previousTotals = calculateFinancialTotalsFromGroups(previousTypeGroups);
  const hasPrevious = previousTotals.count > 0;

  const spanDays = diffDaysInclusive(startDateStr, endDateStr);
  const activeChartGroups =
    period === "daily" ? (chartDateGroups ?? []) : periodDateGroups;

  let chartSeries: ChartSeriesPoint[];
  if (period === "daily") {
    chartSeries = buildDailySeriesFromGroups(
      chartStartStr,
      chartEndStr,
      activeChartGroups,
      "weekdayShort"
    );
  } else if (period === "weekly") {
    chartSeries = buildDailySeriesFromGroups(
      startDateStr,
      endDateStr,
      activeChartGroups,
      "weekdayShort"
    );
  } else if (spanDays <= 45) {
    chartSeries = buildDailySeriesFromGroups(
      startDateStr,
      endDateStr,
      activeChartGroups,
      "short"
    );
  } else {
    const monthBuckets = new Map<string, { income: number; expenses: number }>();
    for (const row of activeChartGroups) {
      const mKey = getManilaDateString(row.date).slice(0, 7);
      const b = monthBuckets.get(mKey) ?? { income: 0, expenses: 0 };
      const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
      if (row.type === "INCOME") b.income += cents;
      else b.expenses += cents;
      monthBuckets.set(mKey, b);
    }
    chartSeries = Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mKey, b]) => {
        const [y, m] = mKey.split("-").map(Number);
        return {
          key: mKey,
          label: formatShortMonthYear(y, m),
          fullLabel: formatMonthYear(y, m),
          income: fromCentavos(b.income),
          expenses: fromCentavos(b.expenses),
          net: fromCentavos(b.income - b.expenses),
        };
      });
  }

  // Highest spending day computed from SQL-aggregated daily groups
  const dayExpenseMap = new Map<string, number>();
  for (const row of periodDateGroups) {
    if (row.type !== "EXPENSE") continue;
    const dStr = getManilaDateString(row.date);
    const cents = row._sum.amount ? toCentavos(row._sum.amount) : 0;
    dayExpenseMap.set(dStr, (dayExpenseMap.get(dStr) ?? 0) + cents);
  }

  let highestSpendingDay: AnalyticsReportDTO["highestSpendingDay"] = null;
  let maxDayCentavos = 0;
  for (const [dStr, cents] of dayExpenseMap.entries()) {
    if (cents > maxDayCentavos) {
      maxDayCentavos = cents;
      highestSpendingDay = {
        date: dStr,
        label: formatDateString(dStr, "MMM d, yyyy"),
        amount: fromCentavos(cents),
      };
    }
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const categoryBreakdown = buildCategoryBreakdownFromGroups(
    categoryGroups,
    categoryMap,
    "EXPENSE"
  );
  const incomeBreakdown = buildCategoryBreakdownFromGroups(
    categoryGroups,
    categoryMap,
    "INCOME"
  );

  const averageDailyExpense = fromCentavos(
    Math.round(currentTotals.totalExpensesCentavos / spanDays)
  );

  const largestExpense = largestExpenseRow
    ? {
        description: largestExpenseRow.description,
        categoryName: largestExpenseRow.category.name,
        amount: fromCentavos(toCentavos(largestExpenseRow.amount)),
      }
    : null;

  return {
    period,
    periodLabel,
    previousPeriodLabel,
    startDate: startDateStr,
    endDate: endDateStr,
    totalIncome: currentTotals.totalIncome,
    totalExpenses: currentTotals.totalExpenses,
    netBalance: currentTotals.netBalance,
    expenseRatio: currentTotals.expenseRatio,
    status: currentTotals.status,
    statusMessage: currentTotals.statusMessage,
    incomeComparison: calculatePeriodComparison(
      currentTotals.totalIncomeCentavos,
      previousTotals.totalIncomeCentavos,
      hasPrevious
    ),
    expenseComparison: calculatePeriodComparison(
      currentTotals.totalExpensesCentavos,
      previousTotals.totalExpensesCentavos,
      hasPrevious
    ),
    netComparison: calculatePeriodComparison(
      currentTotals.netBalanceCentavos,
      previousTotals.netBalanceCentavos,
      hasPrevious
    ),
    chartSeries,
    categoryBreakdown,
    incomeBreakdown,
    transactions: cappedTransactions.map(serializeTransaction),
    highestSpendingDay,
    largestExpense,
    highestSpendingCategory: categoryBreakdown[0] ?? null,
    averageDailyExpense,
    transactionCount: currentTotals.count,
    transactionsLimit: ANALYTICS_TRANSACTIONS_LIMIT,
  };
}
