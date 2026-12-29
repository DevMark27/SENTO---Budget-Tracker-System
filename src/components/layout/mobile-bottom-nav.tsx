"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  LayoutDashboard,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

const MOBILE_ITEMS = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Expenses", href: "/expenses", icon: ArrowDownRight },
  { label: "Income", href: "/income", icon: ArrowUpRight },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
] as const;

export function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const pathname = usePathname();

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 right-3 z-30 lg:hidden">
      <nav
        aria-label="Mobile bottom navigation"
        className="clay-card pointer-events-auto mx-auto flex h-16 max-w-md items-center justify-around rounded-2xl border border-border/90 bg-card/95 px-2 backdrop-blur-md"
      >
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-all",
                isActive
                  ? "clay-pill bg-income-soft text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          aria-label="More pages"
        >
          <Menu className="h-4.5 w-4.5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
