import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { TransactionLedger } from "@/components/transactions/transaction-ledger";
import { TableLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getCategories } from "@/lib/services/categories";
import { getUserSettings } from "@/lib/services/settings";
import {
  getTransactions,
  type TransactionSortOption,
} from "@/lib/services/transactions";
import type { TransactionType } from "@/types/sento";

export const metadata: Metadata = {
  title: "Transactions",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickString(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseSort(value: string | undefined): TransactionSortOption {
  if (
    value === "oldest" ||
    value === "highest" ||
    value === "lowest" ||
    value === "newest"
  ) {
    return value;
  }
  return "newest";
}

function parseType(value: string | undefined): TransactionType | undefined {
  if (value === "INCOME" || value === "EXPENSE") return value;
  return undefined;
}

async function TransactionsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const type = parseType(pickString(sp.type));
  const categoryId = pickString(sp.categoryId);
  const account = pickString(sp.account);
  const search = pickString(sp.search);
  const startDate = pickString(sp.startDate);
  const endDate = pickString(sp.endDate);
  const sortBy = parseSort(pickString(sp.sortBy));
  const page = Number(pickString(sp.page)) || 1;

  const [result, categories, settings] = await Promise.all([
    getTransactions({
      type,
      categoryId,
      account,
      search,
      startDate,
      endDate,
      sortBy,
      page,
      pageSize: 15,
    }),
    getCategories(),
    getUserSettings(),
  ]);

  return (
    <TransactionLedger
      mode="ALL"
      items={result.items}
      totalCount={result.totalCount}
      page={result.page}
      pageSize={result.pageSize}
      totalPages={result.totalPages}
      summary={result.summary}
      categories={categories}
      dateFormat={settings.dateFormat}
      filters={{
        type: type ?? "ALL",
        categoryId,
        account,
        search,
        startDate,
        endDate,
        sortBy,
      }}
    />
  );
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableLoadingSkeleton />}>
      <TransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}
