import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required.")
    .max(50, "Category name must be 50 characters or fewer."),
  type: z.enum(["INCOME", "EXPENSE"], {
    message: "Select Income or Expense.",
  }),
  icon: z.string().trim().min(1, "Select an icon.").max(40),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Select a valid hex color."),
});

export type CategoryFormInput = z.input<typeof categorySchema>;
export type CategoryParsedInput = z.output<typeof categorySchema>;
