export type NavIconKey =
  | "dashboard"
  | "expenses"
  | "income"
  | "analytics"
  | "transactions"
  | "budgets"
  | "categories"
  | "settings";

export type NavGroupKey = "MAIN" | "MANAGEMENT";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  group: NavGroupKey;
  title: string;
  subtitle: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    group: "MAIN",
    title: "Dashboard",
    subtitle: "Your financial overview at a glance",
  },
  {
    label: "Expenses",
    href: "/expenses",
    icon: "expenses",
    group: "MAIN",
    title: "Expenses",
    subtitle: "Monitor and manage your daily spending",
  },
  {
    label: "Income",
    href: "/income",
    icon: "income",
    group: "MAIN",
    title: "Income",
    subtitle: "Record and review money you earned",
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: "analytics",
    group: "MAIN",
    title: "Analytics",
    subtitle: "Daily, weekly, monthly, and custom financial insights",
  },
  {
    label: "Transactions",
    href: "/transactions",
    icon: "transactions",
    group: "MAIN",
    title: "Transactions",
    subtitle: "Complete history of all income and expenses",
  },
  {
    label: "Budgets",
    href: "/budgets",
    icon: "budgets",
    group: "MANAGEMENT",
    title: "Budgets",
    subtitle: "Monthly spending limits by expense category",
  },
  {
    label: "Categories",
    href: "/categories",
    icon: "categories",
    group: "MANAGEMENT",
    title: "Categories",
    subtitle: "Customize expense and income classifications",
  },
  {
    label: "Settings",
    href: "/settings",
    icon: "settings",
    group: "MANAGEMENT",
    title: "Settings",
    subtitle: "Appearance, regional preferences, and workspace info",
  },
] as const;

export const MAIN_NAV_ITEMS = NAV_ITEMS.filter((item) => item.group === "MAIN");
export const MANAGEMENT_NAV_ITEMS = NAV_ITEMS.filter(
  (item) => item.group === "MANAGEMENT"
);

export function getNavItemByPathname(pathname: string): NavItem {
  const matched = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  return matched ?? NAV_ITEMS[0];
}
