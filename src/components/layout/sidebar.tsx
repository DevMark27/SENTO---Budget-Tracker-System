"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Tags,
  X,
} from "lucide-react";
import { SentoLogo } from "@/components/layout/sento-logo";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  MAIN_NAV_ITEMS,
  MANAGEMENT_NAV_ITEMS,
  type NavIconKey,
  type NavItem,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<NavIconKey, React.ComponentType<{ className?: string }>> =
  {
    dashboard: LayoutDashboard,
    expenses: ArrowDownRight,
    income: ArrowUpRight,
    analytics: BarChart3,
    transactions: ArrowLeftRight,
    budgets: PiggyBank,
    categories: Tags,
    settings: Settings,
  };

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  React.useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const renderNavGroup = (
    heading: string,
    items: readonly NavItem[],
    isCollapsed: boolean,
    closeOnClick: boolean
  ) => (
    <div className="space-y-1.5">
      {!isCollapsed ? (
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-sidebar-muted/75">
          {heading}
        </p>
      ) : (
        <div className="mx-3 my-2 h-px bg-sidebar-border" />
      )}
      {items.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        const linkElement = (
          <Link
            key={item.href}
            href={item.href}
            onClick={closeOnClick ? onCloseMobile : undefined}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
              isCollapsed ? "justify-center px-2.5" : "",
              isActive
                ? "clay-nav-active bg-sidebar-accent text-sidebar-foreground font-semibold"
                : "text-sidebar-muted hover:bg-sidebar-accent/55 hover:text-sidebar-foreground"
            )}
          >
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-primary"
              />
            ) : null}
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                isActive
                  ? "bg-primary/18 text-primary"
                  : "text-sidebar-muted group-hover:text-sidebar-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
          </Link>
        );

        if (isCollapsed) {
          return (
            <Tooltip key={item.href} delayDuration={120}>
              <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        }

        return linkElement;
      })}
    </div>
  );

  const renderNav = (isCollapsed: boolean, closeOnClick: boolean) => (
    <nav
      aria-label="Primary navigation"
      className="flex-1 space-y-4 overflow-y-auto px-3 py-4"
    >
      {renderNavGroup("Main", MAIN_NAV_ITEMS, isCollapsed, closeOnClick)}
      {renderNavGroup(
        "Management",
        MANAGEMENT_NAV_ITEMS,
        isCollapsed,
        closeOnClick
      )}
    </nav>
  );

  return (
    <TooltipProvider>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
          collapsed ? "w-[78px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed ? "justify-center" : "justify-start"
          )}
        >
          <Link
            href="/dashboard"
            className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Sento Dashboard"
          >
            <SentoLogo collapsed={collapsed} showTagline={!collapsed} />
          </Link>
        </div>

        {renderNav(collapsed, false)}

        {!collapsed ? (
          <div className="shrink-0 border-t border-sidebar-border p-3">
            <div className="clay-nav-active rounded-2xl bg-sidebar-accent/80 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                Sento Finance
              </p>
              <p className="mt-0.5 text-xs text-sidebar-muted">
                Every Centavo Counts.
              </p>
            </div>
          </div>
        ) : null}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col rounded-r-3xl bg-sidebar text-sidebar-foreground shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
              <Link
                href="/dashboard"
                onClick={onCloseMobile}
                aria-label="Sento Dashboard"
              >
                <SentoLogo showTagline />
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {renderNav(false, true)}

            <div className="border-t border-sidebar-border p-4">
              <div className="clay-nav-active rounded-2xl bg-sidebar-accent/80 px-3.5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  Sento Finance
                </p>
                <p className="mt-0.5 text-xs text-sidebar-muted">
                  Every Centavo Counts.
                </p>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </TooltipProvider>
  );
}
