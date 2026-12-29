"use client";

import * as React from "react";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { QuickAddProvider } from "@/components/providers/quick-add-provider";

const SIDEBAR_STORAGE_KEY = "sento:sidebar-collapsed";
const SIDEBAR_EVENT = "sento:sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerSidebarSnapshot(): boolean {
  return false;
}

interface AppShellProps {
  children: React.ReactNode;
  categoriesHydrator?: React.ReactNode;
}

export function AppShell({ children, categoriesHydrator }: AppShellProps) {
  const collapsed = React.useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getServerSidebarSnapshot
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleToggleCollapse = React.useCallback(() => {
    const next = !getSidebarSnapshot();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCloseMobile = React.useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleOpenMobile = React.useCallback(() => {
    setMobileOpen(true);
  }, []);

  return (
    <QuickAddProvider>
      {categoriesHydrator}
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={handleCloseMobile}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            onOpenMobileMenu={handleOpenMobile}
            sidebarCollapsed={collapsed}
            onToggleSidebar={handleToggleCollapse}
          />
          <main className="flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>

        <MobileBottomNav onOpenMenu={handleOpenMobile} />
      </div>
    </QuickAddProvider>
  );
}
