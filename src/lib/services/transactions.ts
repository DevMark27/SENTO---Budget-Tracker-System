import type { Prisma } from "@/generated/prisma/client";
import {
  calculateFinancialTotalsFromGroups,
  fromCentavos,
  toCentavos,
} from "@/lib/calculations/finance";
import {
  formatPHP,
  getManilaDateString,
  isValidDateString,
  parseManilaDateEnd,
  parseManilaDateStart,
} from "@/lib/format";
import { getPrisma } from "@/lib/prisma";
import type { TransactionDTO, TransactionType } from "@/types/sento";

export type TransactionSortOption = "newest" | "oldest" | "highest" | "lowest";

export interface TransactionFilterParams {
  type?: TransactionType;
  categoryId?: string;
  account?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: TransactionSortOption;
  page?: number;
  pageSize?: number;
}

export interface TransactionQueryResult {
  items: TransactionDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    count: number;
  };
}

type TransactionWithCategory = Prisma.TransactionGetPayload<{
  include: { category: true };
}>;

export function serializeTransaction(tx: TransactionWithCategory): TransactionDTO {
  const amountNum = fromCentavos(toCentavos(tx.amount));
  return {
    id: tx.id,
    type: tx.type,
    description: tx.description,
    amount: amountNum,
    amountFormatted: formatPHP(amountNum),
    categoryId: tx.categoryId,
    categoryName: tx.category.name,
    categoryIcon: tx.category.icon,
    categoryColor: tx.category.color,
    categoryIsActive: tx.category.isActive,
    date: getManilaDateString(tx.date),
    dateIso: tx.date.toISOString(),
    account: tx.account,
    notes: tx.notes,
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: TransactionSortOption
): Prisma.TransactionOrderByWithRelationInput[] {
  switch (sortBy) {
    case "oldest":
      return [{ date: "asc" }, { createdAt: "asc" }];
    case "highest":
      return [{ amount: "desc" }, { date: "desc" }];
    case "lowest":
      return [{ amount: "asc" }, { date: "desc" }];
    case "newest":
    default:
      return [{ date: "desc" }, { createdAt: "desc" }];
  }
}

export async function getTransactions(
  params: TransactionFilterParams = {}
): Promise<TransactionQueryResult> {
  const prisma = getPrisma();

  const pageSize = Math.min(Math.max(params.pageSize ?? 15, 5), 100);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const sortBy = params.sortBy ?? "newest";

  const where: Prisma.TransactionWhereInput = {};

  if (params.type === "INCOME" || params.type === "EXPENSE") {
    where.type = params.type;
  }

  if (params.categoryId && params.categoryId !== "ALL") {
    where.categoryId = params.categoryId;
  }

  if (params.account && params.account !== "ALL") {
    if (params.account === "NONE") {
      where.account = null;
    } else {
      where.account = params.account;
    }
  }

  if (params.search && params.search.trim().length > 0) {
    const query = params.search.trim();
    where.OR = [
      { description: { contains: query, mode: "insensitive" } },
      { notes: { contains: query, mode: "insensitive" } },
      { category: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  const dateFilter: Prisma.DateTimeFilter = {};
  if (isValidDateString(params.startDate)) {
    dateFilter.gte = parseManilaDateStart(params.startDate);
  }
  if (isValidDateString(params.endDate)) {
    dateFilter.lte = parseManilaDateEnd(params.endDate);
  }
  if (dateFilter.gte || dateFilter.lte) {
    where.date = dateFilter;
  }

  const groupedTotals = await prisma.transaction.groupBy({
    by: ["type"],
    where,
    _sum: { amount: true },
    _count: { _all: true },
  });

  const totals = calculateFinancialTotalsFromGroups(groupedTotals);
  const totalCount = totals.count;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.transaction.findMany({
    where,
    include: { category: true },
    orderBy: buildOrderBy(sortBy),
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    items: rows.map(serializeTransaction),
    totalCount,
    page,
    pageSize,
    totalPages,
    summary: {
      totalIncome: totals.totalIncome,
      totalExpenses: totals.totalExpenses,
      netBalance: totals.netBalance,
      count: totalCount,
    },
  };
}
