"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { useQuickAdd } from "@/components/providers/quick-add-provider";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { getNavItemByPathname } from "@/lib/navigation";

interface TopbarProps {
  onOpenMobileMenu: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function Topbar({
  onOpenMobileMenu,
  sidebarCollapsed = false,
  onToggleSidebar,
}: TopbarProps) {
  const pathname = usePathname();
  const route = getNavItemByPathname(pathname);
  const { notifications } = useQuickAdd();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-4 backdrop-blur-md sm:gap-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="clay-btn-surface inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {onToggleSidebar ? (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="clay-btn-surface hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-all hover:bg-secondary active:translate-y-[1px] lg:inline-flex cursor-pointer"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4 text-primary" />
            ) : (
              <PanelLeftClose className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        ) : null}

        <div className="min-w-0">
          <div className="hidden items-center gap-1 text-[11px] font-medium text-muted-foreground sm:flex">
            <span>Sento</span>
            <ChevronRight className="h-3 w-3" />
            <span className="capitalize">{route.group.toLowerCase()}</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-foreground">{route.label}</span>
          </div>
          <p className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
            {route.title}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <NotificationsMenu notifications={notifications} />

        <ThemeToggle />

        <Button
          asChild
          variant="outline"
          size="icon"
          className="hidden h-9 w-9 sm:inline-flex"
          title="Settings"
        >
          <Link href="/settings" aria-label="Settings">
            <Settings className="h-4 w-4 text-muted-foreground" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
