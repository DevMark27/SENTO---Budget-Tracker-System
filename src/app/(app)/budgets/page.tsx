import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { BudgetsView } from "@/components/budgets/budgets-view";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getManilaNowParts } from "@/lib/format";
import { getBudgetsOverview } from "@/lib/services/budgets";
import { getCategories } from "@/lib/services/categories";

export const metadata: Metadata = {
  title: "Budgets",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function BudgetsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const now = getManilaNowParts();
  let year = now.year;
  let month = now.month;

  const rawMonth = Array.isArray(sp.month) ? sp.month[0] : sp.month;
  if (rawMonth && /^\d{4}-\d{2}$/.test(rawMonth)) {
    const [y, m] = rawMonth.split("-").map(Number);
    if (y >= 2020 && y <= 2100 && m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  }

  const [overview, expenseCategories] = await Promise.all([
    getBudgetsOverview(year, month),
    getCategories({ type: "EXPENSE" }),
  ]);

  return (
    <BudgetsView overview={overview} expenseCategories={expenseCategories} />
  );
}

export default function BudgetsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageLoadingSkeleton cards={4} />}>
      <BudgetsContent searchParams={searchParams} />
    </Suspense>
  );
}
