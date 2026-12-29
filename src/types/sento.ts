export type TransactionType = "INCOME" | "EXPENSE";
export type WeekStart = "MONDAY" | "SUNDAY";
export type DateFormatOption =
  | "MMM d, yyyy"
  | "yyyy-MM-dd"
  | "dd/MM/yyyy"
  | "MM/dd/yyyy";

export type FinancialStatus = "positive" | "negative" | "balanced" | "neutral";
export type BudgetStatus = "normal" | "warning" | "exceeded";
export type AnalyticsPeriod = "daily" | "weekly" | "monthly" | "custom";
export type DashboardPeriod = "daily" | "weekly" | "monthly";

export interface UserSettingsDTO {
  id: string;
  name: string;
  email: string | null;
  currency: string;
  currencySymbol: string;
  timezone: string;
  dateFormat: DateFormatOption;
  weekStartsOn: WeekStart;
  budgetWarningThreshold: number;
}

export interface CategoryDTO {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: boolean;
  isActive: boolean;
  transactionCount: number;
  budgetCount: number;
}

export interface TransactionDTO {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  amountFormatted: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  categoryIsActive: boolean;
  date: string; // YYYY-MM-DD in Asia/Manila
  dateIso: string;
  account: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PeriodComparisonDTO {
  previousAmount: number;
  deltaAmount: number;
  percentChange: number | null;
  hasPreviousData: boolean;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  percentage: number;
  transactionCount: number;
}

export interface ChartSeriesPoint {
  key: string;
  label: string;
  fullLabel: string;
  income: number;
  expenses: number;
  net: number;
}

export interface DashboardDataDTO {
  period: DashboardPeriod;
  periodLabel: string;
  previousPeriodLabel: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpenses: number;
  periodNetBalance: number;
  allTimeNetBalance: number;
  allTimeIncome: number;
  allTimeExpenses: number;
  expenseRatio: number | null;
  status: FinancialStatus;
  statusMessage: string;
  incomeComparison: PeriodComparisonDTO;
  expenseComparison: PeriodComparisonDTO;
  netComparison: PeriodComparisonDTO;
  chartSeries: ChartSeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  recentTransactions: TransactionDTO[];
  transactionCount: number;
}

export interface AnalyticsReportDTO {
  period: AnalyticsPeriod;
  periodLabel: string;
  previousPeriodLabel: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  expenseRatio: number | null;
  status: FinancialStatus;
  statusMessage: string;
  incomeComparison: PeriodComparisonDTO;
  expenseComparison: PeriodComparisonDTO;
  netComparison: PeriodComparisonDTO;
  chartSeries: ChartSeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  transactions: TransactionDTO[];
  highestSpendingDay: {
    date: string;
    label: string;
    amount: number;
  } | null;
  largestExpense: {
    description: string;
    categoryName: string;
    amount: number;
  } | null;
  highestSpendingCategory: CategoryBreakdownItem | null;
  averageDailyExpense: number;
  transactionCount: number;
  transactionsLimit: number;
}

export interface BudgetItemDTO {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  categoryIsActive: boolean;
  month: number;
  year: number;
  limit: number;
  spent: number;
  remaining: number;
  percentConsumed: number;
  status: BudgetStatus;
}

export interface BudgetOverviewDTO {
  month: number;
  year: number;
  monthLabel: string;
  warningThreshold: number;
  totalBudgeted: number;
  totalSpentInBudgeted: number;
  totalMonthlyExpenses: number;
  totalRemaining: number;
  overallPercentConsumed: number;
  exceededCount: number;
  warningCount: number;
  items: BudgetItemDTO[];
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message?: string;
  data?: T;
  fieldErrors?: Record<string, string[]>;
}
