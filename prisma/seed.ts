import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  PrismaClient,
  TransactionType,
  WeekStart,
} from "../src/generated/prisma/client";

export const DEFAULT_USER_ID = "sento-default-user";

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Food", icon: "utensils", color: "#E07A5F" },
  { name: "Transportation", icon: "car", color: "#3B82F6" },
  { name: "Shopping", icon: "shopping-bag", color: "#8B5CF6" },
  { name: "Bills and Utilities", icon: "receipt", color: "#F59E0B" },
  { name: "Health", icon: "heart-pulse", color: "#EF4444" },
  { name: "Education", icon: "graduation-cap", color: "#0EA5E9" },
  { name: "Entertainment", icon: "film", color: "#EC4899" },
  { name: "Personal Care", icon: "sparkles", color: "#14B8A6" },
  { name: "Family", icon: "users", color: "#6366F1" },
  { name: "Other", icon: "circle-dot", color: "#64748B" },
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  { name: "Salary", icon: "briefcase", color: "#16A875" },
  { name: "Freelance", icon: "laptop", color: "#10B981" },
  { name: "Business", icon: "store", color: "#0D9488" },
  { name: "Allowance", icon: "wallet", color: "#059669" },
  { name: "Investment Returns", icon: "trending-up", color: "#22C55E" },
  { name: "Other Income", icon: "coins", color: "#14B8A6" },
] as const;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Configure .env before seeding.");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log("Seeding SENTO default workspace and categories...");

    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      update: {},
      create: {
        id: DEFAULT_USER_ID,
        name: "Personal",
        currency: "PHP",
        currencySymbol: "₱",
        timezone: "Asia/Manila",
        dateFormat: "MMM d, yyyy",
        weekStartsOn: WeekStart.MONDAY,
        budgetWarningThreshold: 75,
      },
    });

    for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
      await prisma.category.upsert({
        where: { name_type: { name: cat.name, type: TransactionType.EXPENSE } },
        update: {
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
        },
        create: {
          name: cat.name,
          type: TransactionType.EXPENSE,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          isActive: true,
          userId: DEFAULT_USER_ID,
        },
      });
    }

    for (const cat of DEFAULT_INCOME_CATEGORIES) {
      await prisma.category.upsert({
        where: { name_type: { name: cat.name, type: TransactionType.INCOME } },
        update: {
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
        },
        create: {
          name: cat.name,
          type: TransactionType.INCOME,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          isActive: true,
          userId: DEFAULT_USER_ID,
        },
      });
    }

    const [expenseCount, incomeCount] = await Promise.all([
      prisma.category.count({ where: { type: TransactionType.EXPENSE } }),
      prisma.category.count({ where: { type: TransactionType.INCOME } }),
    ]);

    console.log(
      `Seed complete: ${expenseCount} expense categories, ${incomeCount} income categories.`
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Failed to seed database:", error);
  process.exit(1);
});
