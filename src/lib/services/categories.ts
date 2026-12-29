import { getPrisma } from "@/lib/prisma";
import type { CategoryDTO, TransactionType } from "@/types/sento";

export async function getCategories(options?: {
  type?: TransactionType;
  activeOnly?: boolean;
}): Promise<CategoryDTO[]> {
  const prisma = getPrisma();

  const categories = await prisma.category.findMany({
    where: {
      ...(options?.type ? { type: options.type } : {}),
      ...(options?.activeOnly ? { isActive: true } : {}),
    },
    orderBy: [
      { isActive: "desc" },
      { type: "asc" },
      { isDefault: "desc" },
      { name: "asc" },
    ],
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    type: cat.type,
    icon: cat.icon,
    color: cat.color,
    isDefault: cat.isDefault,
    isActive: cat.isActive,
    transactionCount: cat._count.transactions,
    budgetCount: cat._count.budgets,
  }));
}
