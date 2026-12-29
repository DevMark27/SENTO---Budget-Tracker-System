import { z } from "zod";
import { isValidDateString } from "@/lib/format";

export const transactionSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"], {
    message: "Please choose a valid transaction type.",
  }),
  amount: z
    .string()
    .trim()
    .min(1, "Amount is required.")
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
      message: "Enter a valid positive amount with up to 2 decimal places.",
    })
    .refine((val) => Number(val) > 0, {
      message: "Amount must be greater than zero.",
    })
    .refine((val) => Number(val) <= 999_999_999.99, {
      message: "Amount exceeds the maximum allowed limit.",
    }),
  description: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(120, "Description must be 120 characters or fewer."),
  categoryId: z.string().trim().min(1, "Please select a category."),
  date: z
    .string()
    .trim()
    .refine((val) => isValidDateString(val), {
      message: "Please select a valid date.",
    }),
  account: z
    .string()
    .trim()
    .max(40, "Payment account must be 40 characters or fewer.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type TransactionFormInput = z.input<typeof transactionSchema>;
export type TransactionParsedInput = z.output<typeof transactionSchema>;
