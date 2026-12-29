"use client";

import * as React from "react";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import type { NotificationItemDTO } from "@/lib/services/notifications";
import type {
  CategoryDTO,
  TransactionDTO,
  TransactionType,
} from "@/types/sento";

interface QuickAddContextValue {
  categories: CategoryDTO[];
  setCategories: (categories: CategoryDTO[]) => void;
  notifications: NotificationItemDTO[];
  setNotifications: (notifications: NotificationItemDTO[]) => void;
  openAddExpense: () => void;
  openAddIncome: () => void;
  openEditTransaction: (tx: TransactionDTO) => void;
}

const QuickAddContext = React.createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = React.useState<CategoryDTO[]>([]);
  const [notifications, setNotifications] = React.useState<
    NotificationItemDTO[]
  >([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [defaultType, setDefaultType] =
    React.useState<TransactionType>("EXPENSE");
  const [lockType, setLockType] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<TransactionDTO | null>(null);

  const openAddExpense = React.useCallback(() => {
    setEditingTx(null);
    setDefaultType("EXPENSE");
    setLockType(false);
    setModalOpen(true);
  }, []);

  const openAddIncome = React.useCallback(() => {
    setEditingTx(null);
    setDefaultType("INCOME");
    setLockType(false);
    setModalOpen(true);
  }, []);

  const openEditTransaction = React.useCallback((tx: TransactionDTO) => {
    setEditingTx(tx);
    setDefaultType(tx.type);
    setLockType(false);
    setModalOpen(true);
  }, []);

  const value = React.useMemo(
    () => ({
      categories,
      setCategories,
      notifications,
      setNotifications,
      openAddExpense,
      openAddIncome,
      openEditTransaction,
    }),
    [
      categories,
      notifications,
      openAddExpense,
      openAddIncome,
      openEditTransaction,
    ]
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <TransactionFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        defaultType={defaultType}
        lockType={lockType}
        editingTransaction={editingTx}
        categories={categories}
      />
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const ctx = React.useContext(QuickAddContext);
  if (!ctx) {
    throw new Error("useQuickAdd must be used within a QuickAddProvider.");
  }
  return ctx;
}

export function CategoriesHydratorClient({
  categories,
  notifications,
}: {
  categories: CategoryDTO[];
  notifications: NotificationItemDTO[];
}) {
  const { setCategories, setNotifications } = useQuickAdd();

  React.useEffect(() => {
    setCategories(categories);
    setNotifications(notifications);
  }, [categories, notifications, setCategories, setNotifications]);

  return null;
}
