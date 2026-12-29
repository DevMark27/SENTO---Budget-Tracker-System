import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "clay-inset flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-secondary/45 px-6 py-12 text-center",
        className
      )}
    >
      {icon ? (
        <div className="clay-pill mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-muted-foreground">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      ) : null}
    </div>
  );
}
