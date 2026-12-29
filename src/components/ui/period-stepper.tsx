"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PeriodStepperProps {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  previousLabel?: string;
  nextLabel?: string;
  showIcon?: boolean;
  className?: string;
}

export function PeriodStepper({
  label,
  onPrevious,
  onNext,
  previousLabel = "Previous period",
  nextLabel = "Next period",
  showIcon = true,
  className,
}: PeriodStepperProps) {
  return (
    <div
      className={cn(
        "clay-inset inline-flex items-center gap-1 rounded-2xl border border-border bg-secondary/60 p-1",
        className
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-8 w-8 rounded-xl"
        onClick={onPrevious}
        aria-label={previousLabel}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="flex items-center gap-2 px-2.5">
        {showIcon ? (
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
        ) : null}
        <span className="whitespace-nowrap text-xs font-semibold text-foreground sm:text-sm">
          {label}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-8 w-8 rounded-xl"
        onClick={onNext}
        aria-label={nextLabel}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
