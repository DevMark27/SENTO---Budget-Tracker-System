import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SettingsView } from "@/components/settings/settings-view";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getDatabaseHealth, getUserSettings } from "@/lib/services/settings";

export const metadata: Metadata = {
  title: "Settings",
};

async function SettingsContent() {
  await connection();
  const [settings, dbHealth] = await Promise.all([
    getUserSettings(),
    getDatabaseHealth(),
  ]);

  return <SettingsView settings={settings} dbHealth={dbHealth} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageLoadingSkeleton cards={3} />}>
      <SettingsContent />
    </Suspense>
  );
}
