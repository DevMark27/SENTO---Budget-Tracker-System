import type { DateFormatOption } from "@/types/sento";

export const DEFAULT_USER_ID = "sento-default-user";

export const PAYMENT_ACCOUNTS = [
  "Cash",
  "Bank",
  "GCash",
  "Maya",
  "Credit Card",
  "Other",
] as const;

export type PaymentAccountLabel = (typeof PAYMENT_ACCOUNTS)[number];

export const CATEGORY_ICON_OPTIONS = [
  { value: "utensils", label: "Food & Dining" },
  { value: "coffee", label: "Coffee" },
  { value: "car", label: "Transport" },
  { value: "shopping-bag", label: "Shopping" },
  { value: "receipt", label: "Bills" },
  { value: "heart-pulse", label: "Health" },
  { value: "graduation-cap", label: "Education" },
  { value: "film", label: "Entertainment" },
  { value: "sparkles", label: "Personal Care" },
  { value: "users", label: "Family" },
  { value: "home", label: "Home" },
  { value: "phone", label: "Utilities / Phone" },
  { value: "gift", label: "Gifts" },
  { value: "plane", label: "Travel" },
  { value: "dumbbell", label: "Fitness" },
  { value: "briefcase", label: "Salary / Work" },
  { value: "laptop", label: "Freelance" },
  { value: "store", label: "Business" },
  { value: "wallet", label: "Allowance" },
  { value: "trending-up", label: "Investments" },
  { value: "coins", label: "Other Income" },
  { value: "circle-dot", label: "Other" },
  { value: "tag", label: "General Tag" },
] as const;

export const CATEGORY_COLOR_OPTIONS = [
  "#16A875", // Emerald
  "#10B981", // Green
  "#0D9488", // Teal
  "#14B8A6", // Cyan-Teal
  "#0EA5E9", // Sky
  "#3B82F6", // Blue
  "#6366F1", // Indigo
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#EF4444", // Red
  "#E07A5F", // Terracotta
  "#F59E0B", // Amber
  "#64748B", // Slate
] as const;

export const DATE_FORMAT_OPTIONS: ReadonlyArray<{
  value: DateFormatOption;
  label: string;
  example: string;
}> = [
  { value: "MMM d, yyyy", label: "MMM d, yyyy", example: "Dec 26, 2026" },
  { value: "yyyy-MM-dd", label: "YYYY-MM-DD", example: "2026-12-26" },
  { value: "dd/MM/yyyy", label: "DD/MM/YYYY", example: "26/12/2026" },
  { value: "MM/dd/yyyy", label: "MM/DD/YYYY", example: "12/26/2026" },
];
