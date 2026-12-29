"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Sento route error:", error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-lg border-expense-border">
      <CardContent className="flex flex-col items-center p-8 sm:p-8 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-expense-soft text-expense">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Unable to load financial data
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Sento ran into an unexpected error while loading this page. Make sure
          your PostgreSQL database is running (e.g.{" "}
          <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
            npm run db:start
          </code>
          ) and try again.
        </p>
        <Button type="button" className="mt-5" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Try Again
        </Button>
      </CardContent>
    </Card>
  );
}
