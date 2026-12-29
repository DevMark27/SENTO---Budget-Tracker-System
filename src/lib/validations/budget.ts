import { z } from "zod";

export const budgetSchema = z.object({
  categoryId: z.string().trim().min(1, "Please select an expense category."),
  amount: z
    .string()
    .trim()
    .min(1, "Budget limit is required.")
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
      message: "Enter a valid positive amount with up to 2 decimal places.",
    })
    .refine((val) => Number(val) > 0, {
      message: "Budget limit must be greater than zero.",
    })
    .refine((val) => Number(val) <= 999_999_999.99, {
      message: "Budget limit is too large.",
    }),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).max(2100),
});

export type BudgetFormInput = z.input<typeof budgetSchema>;
export type BudgetParsedInput = z.output<typeof budgetSchema>;
