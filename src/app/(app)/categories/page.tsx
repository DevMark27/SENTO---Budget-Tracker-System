import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CategoriesView } from "@/components/categories/categories-view";
import { PageLoadingSkeleton } from "@/components/ui/loading-skeleton";
import { getCategories } from "@/lib/services/categories";

export const metadata: Metadata = {
  title: "Categories",
};

async function CategoriesContent() {
  await connection();
  const categories = await getCategories();
  return <CategoriesView categories={categories} />;
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<PageLoadingSkeleton cards={2} />}>
      <CategoriesContent />
    </Suspense>
  );
}
