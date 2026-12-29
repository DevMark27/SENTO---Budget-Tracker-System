import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getManilaNowParts, isValidDateString } from "@/lib/format";
import { getAnalyticsReport } from "@/lib/services/analytics";
import { getUserSettings } from "@/lib/services/settings";
import type { AnalyticsPeriod } from "@/types/sento";

export const metadata: Metadata = {
  title: "Analytics",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pickString(
  val: string | string[] | undefined
): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

function parsePeriod(val: string | undefined): AnalyticsPeriod {
  if (
    val === "daily" ||
    val === "weekly" ||
    val === "monthly" ||
    val === "custom"
  ) {
    return val;
  }
  return "monthly";
}

async function AnalyticsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const nowParts = getManilaNowParts();

  const period = parsePeriod(pickString(sp.period));
  const rawDate = pickString(sp.date);
  const selectedDate = isValidDateString(rawDate) ? rawDate : nowParts.dateStr;

  const rawMonth = pickString(sp.month);
  const defaultMonth = `${nowParts.year}-${String(nowParts.month).padStart(2, "0")}`;
  const selectedMonth =
    rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

  const startDate = pickString(sp.startDate);
  const endDate = pickString(sp.endDate);

  const [report, settings] = await Promise.all([
    getAnalyticsReport({
      period,
      date: selectedDate,
      month: selectedMonth,
      startDate,
      endDate,
    }),
    getUserSettings(),
  ]);

  return (
    <AnalyticsView
      report={report}
      dateFormat={settings.dateFormat}
      weekStartsOn={settings.weekStartsOn}
      selectedDate={selectedDate}
      selectedMonth={selectedMonth}
    />
  );
}

export default function AnalyticsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageLoadingSkeleton cards={3} />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
