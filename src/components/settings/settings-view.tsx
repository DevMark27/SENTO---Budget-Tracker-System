"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Coins,
  Database,
  Globe,
  Loader2,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateSettingsAction } from "@/app/actions/settings";
import { SentoLogo } from "@/components/layout/sento-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { DATE_FORMAT_OPTIONS } from "@/lib/constants";
import { formatPHP } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  settingsSchema,
  type SettingsFormInput,
} from "@/lib/validations/settings";
import type { UserSettingsDTO } from "@/types/sento";

interface SettingsViewProps {
  settings: UserSettingsDTO;
  dbHealth: {
    connected: boolean;
    errorMessage?: string;
    counts: {
      transactions: number;
      expenseCategories: number;
      incomeCategories: number;
      budgets: number;
    };
  };
}

const THEME_OPTIONS = [
  {
    value: "light",
    title: "Minimalist Clay SaaS",
    description: "Soft clay white workspace with Midnight Navy sidebar",
    icon: Sun,
  },
  {
    value: "dark",
    title: "Dark Fintech Clay",
    description: "Midnight Navy workspace with sculpted slate cards",
    icon: Moon,
  },
  {
    value: "system",
    title: "System Preference",
    description: "Automatically match your operating system appearance",
    icon: Monitor,
  },
] as const;

const emptySubscribe = () => () => {};

export function SettingsView({ settings, dbHealth }: SettingsViewProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const form = useForm<SettingsFormInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: settings.name,
      dateFormat: settings.dateFormat,
      weekStartsOn: settings.weekStartsOn,
      budgetWarningThreshold: settings.budgetWarningThreshold,
    },
  });

  const onSubmit = async (values: SettingsFormInput) => {
    const res = await updateSettingsAction(values);
    if (!res.success) {
      toast.error(res.message ?? "Unable to save settings.");
      return;
    }
    toast.success(res.message ?? "Settings saved.");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Workspace Settings
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Manage your visual theme, regional formatting, and workspace details.
        </p>
      </div>

      {/* Appearance Section */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Choose between Sento&apos;s Minimalist Clay SaaS (default) and Dark
            Fintech Clay themes. Your choice persists across sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = mounted && theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setTheme(option.value);
                    toast.success(`Theme switched to ${option.title}.`);
                  }}
                  aria-pressed={selected}
                  className={cn(
                    "clay-card-interactive flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    selected
                      ? "clay-card border-primary bg-card ring-2 ring-primary/35"
                      : "clay-inset border-border bg-background/80 hover:bg-secondary/60"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={cn(
                        "clay-pill flex h-10 w-10 items-center justify-center rounded-xl",
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-card text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    {selected ? <Badge variant="income">Active</Badge> : null}
                  </div>
                  <p className="mt-3 text-sm font-semibold text-foreground">
                    {option.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Regional & Preferences Form */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Regional & Reporting Preferences</CardTitle>
            <CardDescription>
              Configure date display, weekly reporting boundaries, and budget
              warning thresholds.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Workspace Display Name</Label>
                <Input id="settings-name" {...form.register("name")} />
                {form.formState.errors.name ? (
                  <p className="text-xs font-medium text-expense">
                    {form.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Coins className="h-3.5 w-3.5 text-primary" />
                    Currency
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Philippine Peso (PHP · ₱)
                  </p>
                  <p className="tabular-nums-currency text-xs text-muted-foreground">
                    Sample: {formatPHP(12450.75)}
                  </p>
                </div>

                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Globe className="h-3.5 w-3.5 text-primary" />
                    Time Zone
                  </div>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Asia/Manila
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Philippine Standard Time (UTC+08:00)
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-date-format">Date Format</Label>
                  <NativeSelect
                    id="settings-date-format"
                    {...form.register("dateFormat")}
                  >
                    {DATE_FORMAT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.example})
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="settings-week-start">Week Starts On</Label>
                  <NativeSelect
                    id="settings-week-start"
                    {...form.register("weekStartsOn")}
                  >
                    <option value="MONDAY">Monday (Default)</option>
                    <option value="SUNDAY">Sunday</option>
                  </NativeSelect>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-threshold">
                  Budget Warning Threshold (%)
                </Label>
                <Input
                  id="settings-threshold"
                  type="number"
                  min={50}
                  max={95}
                  {...form.register("budgetWarningThreshold")}
                />
                <p className="text-xs text-muted-foreground">
                  Categories reaching this percentage of their monthly limit
                  show a warning indicator before reaching 100%.
                </p>
                {form.formState.errors.budgetWarningThreshold ? (
                  <p className="text-xs font-medium text-expense">
                    {form.formState.errors.budgetWarningThreshold.message}
                  </p>
                ) : null}
              </div>

              <div className="pt-2">
                <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Preferences"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* General Information & Database Status */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-4.5 w-4.5 text-primary" />
                  Data & Database Status
                </CardTitle>
                <Badge variant={dbHealth.connected ? "income" : "expense"}>
                  {dbHealth.connected ? "Connected" : "Disconnected"}
                </Badge>
              </div>
              <CardDescription>
                Live PostgreSQL storage managed through Prisma with exact
                Decimal precision.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <p className="text-xs text-muted-foreground">Transactions</p>
                  <p className="tabular-nums-currency mt-1 text-xl font-bold text-foreground">
                    {dbHealth.counts.transactions}
                  </p>
                </div>
                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Monthly Budgets
                  </p>
                  <p className="tabular-nums-currency mt-1 text-xl font-bold text-foreground">
                    {dbHealth.counts.budgets}
                  </p>
                </div>
                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Active Expense Categories
                  </p>
                  <p className="tabular-nums-currency mt-1 text-xl font-bold text-foreground">
                    {dbHealth.counts.expenseCategories}
                  </p>
                </div>
                <div className="clay-inset rounded-2xl border border-border/80 bg-secondary/45 p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Active Income Categories
                  </p>
                  <p className="tabular-nums-currency mt-1 text-xl font-bold text-foreground">
                    {dbHealth.counts.incomeCategories}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="space-y-3">
              <SentoLogo variant="surface" size="lg" showTagline />
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Workspace & Future Authentication
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Personal Budget &amp; Expense Tracker
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-income" />
                <p>
                  Running in single-user personal mode. All database models
                  already include extensible user ownership references for
                  future multi-user sign-in.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-income" />
                <p>
                  Manual-entry personal finance design: no automatic bank
                  connections or account transfers required.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
