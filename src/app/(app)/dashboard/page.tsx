import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getDashboardData } from "@/lib/services/analytics";
import { getUserSettings } from "@/lib/services/settings";
import type { DashboardPeriod } from "@/types/sento";

export const metadata: Metadata = {
  title: "Dashboard",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function parsePeriod(raw: string | string[] | undefined): DashboardPeriod {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === "daily" || val === "weekly" || val === "monthly") {
    return val;
  }
  return "monthly";
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const sp = await searchParams;
  const period = parsePeriod(sp.period);

  const [data, settings] = await Promise.all([
    getDashboardData(period),
    getUserSettings(),
  ]);

  return <DashboardView data={data} dateFormat={settings.dateFormat} />;
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<PageLoadingSkeleton cards={3} />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
