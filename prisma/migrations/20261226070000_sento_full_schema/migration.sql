-- CreateEnum
CREATE TYPE "WeekStart" AS ENUM ('MONDAY', 'SUNDAY');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Personal',
    "currency" TEXT NOT NULL DEFAULT 'PHP',
    "currencySymbol" TEXT NOT NULL DEFAULT '₱',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Manila',
    "dateFormat" TEXT NOT NULL DEFAULT 'MMM d, yyyy',
    "weekStartsOn" "WeekStart" NOT NULL DEFAULT 'MONDAY',
    "budgetWarningThreshold" INTEGER NOT NULL DEFAULT 75,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budgets" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- AlterTable categories
ALTER TABLE "categories"
    ADD COLUMN "icon" TEXT NOT NULL DEFAULT 'tag',
    ADD COLUMN "color" TEXT NOT NULL DEFAULT '#16A875',
    ADD COLUMN "isDefault" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "userId" TEXT;

-- AlterTable transactions: preserve any existing data while evolving columns
ALTER TABLE "transactions" ADD COLUMN "account" TEXT;
ALTER TABLE "transactions" ADD COLUMN "userId" TEXT;

UPDATE "transactions" t
SET "account" = a."name"
FROM "accounts" a
WHERE t."accountId" = a."id";

ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "transactions_accountId_fkey";
DROP INDEX IF EXISTS "transactions_accountId_idx";
DROP INDEX IF EXISTS "transactions_transactionDate_idx";
DROP INDEX IF EXISTS "transactions_type_transactionDate_idx";
DROP INDEX IF EXISTS "categories_type_idx";

ALTER TABLE "transactions" DROP COLUMN "accountId";
ALTER TABLE "transactions" RENAME COLUMN "description" TO "notes";
ALTER TABLE "transactions" RENAME COLUMN "title" TO "description";
ALTER TABLE "transactions" RENAME COLUMN "transactionDate" TO "date";

-- Drop old accounts table (payment accounts are optional transaction labels only)
DROP TABLE IF EXISTS "accounts";

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "categories_type_isActive_idx" ON "categories"("type", "isActive");
CREATE INDEX "categories_userId_idx" ON "categories"("userId");
CREATE INDEX "transactions_date_idx" ON "transactions"("date");
CREATE INDEX "transactions_type_date_idx" ON "transactions"("type", "date");
CREATE INDEX "transactions_account_idx" ON "transactions"("account");
CREATE INDEX "transactions_userId_idx" ON "transactions"("userId");
CREATE INDEX "budgets_year_month_idx" ON "budgets"("year", "month");
CREATE INDEX "budgets_userId_idx" ON "budgets"("userId");
CREATE UNIQUE INDEX "budgets_categoryId_month_year_key" ON "budgets"("categoryId", "month", "year");

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
