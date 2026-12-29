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

export const metadata: Metadata = {
  title: "Expenses",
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

async function ExpensesContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const categoryId = pickString(sp.categoryId);
  const account = pickString(sp.account);
  const search = pickString(sp.search);
  const startDate = pickString(sp.startDate);
  const endDate = pickString(sp.endDate);
  const sortBy = parseSort(pickString(sp.sortBy));
  const page = Number(pickString(sp.page)) || 1;

  const [result, categories, settings] = await Promise.all([
    getTransactions({
      type: "EXPENSE",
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
      mode="EXPENSE"
      items={result.items}
      totalCount={result.totalCount}
      page={result.page}
      pageSize={result.pageSize}
      totalPages={result.totalPages}
      summary={result.summary}
      categories={categories}
      dateFormat={settings.dateFormat}
      filters={{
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

export default function ExpensesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableLoadingSkeleton />}>
      <ExpensesContent searchParams={searchParams} />
    </Suspense>
  );
}
