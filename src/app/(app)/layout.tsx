import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { CategoriesHydratorClient } from "@/components/providers/quick-add-provider";
import { getCategories } from "@/lib/services/categories";
import {
  getFinancialNotifications,
  type NotificationItemDTO,
} from "@/lib/services/notifications";
import type { CategoryDTO } from "@/types/sento";

async function ShellDataHydrator() {
  await connection();
  let categories: CategoryDTO[] = [];
  let notifications: NotificationItemDTO[] = [];

  try {
    [categories, notifications] = await Promise.all([
      getCategories(),
      getFinancialNotifications(),
    ]);
  } catch (error) {
    console.error("ShellDataHydrator database connection error:", error);
  }

  return (
    <CategoriesHydratorClient
      categories={categories}
      notifications={notifications}
    />
  );
}

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AppShell
      categoriesHydrator={
        <Suspense fallback={null}>
          <ShellDataHydrator />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
