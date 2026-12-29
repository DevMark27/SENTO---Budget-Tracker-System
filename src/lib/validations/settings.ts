import { z } from "zod";

export const settingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(60, "Display name must be 60 characters or fewer."),
  dateFormat: z.enum(["MMM d, yyyy", "yyyy-MM-dd", "dd/MM/yyyy", "MM/dd/yyyy"]),
  weekStartsOn: z.enum(["MONDAY", "SUNDAY"]),
  budgetWarningThreshold: z
    .union([z.number(), z.string()])
    .transform((val) => (typeof val === "string" ? val.trim() : String(val)))
    .refine((val) => /^\d+$/.test(val), {
      message: "Enter a whole percentage between 50 and 95.",
    })
    .transform((val) => Number.parseInt(val, 10))
    .refine((val) => val >= 50 && val <= 95, {
      message: "Threshold must be between 50% and 95%.",
    }),
});

export type SettingsFormInput = z.input<typeof settingsSchema>;
export type SettingsParsedInput = z.output<typeof settingsSchema>;
