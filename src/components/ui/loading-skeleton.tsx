import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-secondary/80", className)}
      aria-hidden="true"
    />
  );
}

export function PageLoadingSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-6 w-44" />
          <SkeletonBlock className="h-4 w-64" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-9 w-28" />
          <SkeletonBlock className="h-9 w-28" />
        </div>
      </div>

      <div
        className={cn(
          "grid gap-4",
          cards === 4
            ? "sm:grid-cols-2 lg:grid-cols-4"
            : "sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {Array.from({ length: cards }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 p-5 sm:p-6">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-8 w-36" />
              <SkeletonBlock className="h-3.5 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <SkeletonBlock className="h-64 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <SkeletonBlock className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TableLoadingSkeleton() {
  return (
    <Card>
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap gap-3">
          <SkeletonBlock className="h-10 flex-1 min-w-[200px]" />
          <SkeletonBlock className="h-10 w-36" />
          <SkeletonBlock className="h-10 w-36" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-12 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
