import Image from "next/image";
import { cn } from "@/lib/utils";

interface SentoLogoProps {
  collapsed?: boolean;
  showTagline?: boolean;
  variant?: "sidebar" | "surface";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function SentoLogo({
  collapsed = false,
  showTagline = false,
  variant = "sidebar",
  size = "md",
  className,
}: SentoLogoProps) {
  const subtitleColor =
    variant === "sidebar" ? "text-sidebar-muted" : "text-muted-foreground";

  if (collapsed) {
    const markHeight = size === "sm" ? 28 : size === "lg" ? 40 : 34;
    return (
      <div className={cn("inline-flex items-center select-none", className)}>
        {variant === "sidebar" ? (
          <Image
            src="/images/sento-logo-mark-dark.png"
            alt="Sento"
            width={markHeight}
            height={markHeight}
            priority
            className="shrink-0 object-contain"
          />
        ) : (
          <>
            <Image
              src="/images/sento-logo-mark-light.png"
              alt="Sento"
              width={markHeight}
              height={markHeight}
              priority
              className="shrink-0 object-contain dark:hidden"
            />
            <Image
              src="/images/sento-logo-mark-dark.png"
              alt="Sento"
              width={markHeight}
              height={markHeight}
              priority
              className="hidden shrink-0 object-contain dark:block"
            />
          </>
        )}
      </div>
    );
  }

  // Aspect ratio of trimmed horizontal lockup is ~3.13:1 (1635 x 522)
  const fullHeight = size === "sm" ? 26 : size === "lg" ? 40 : 32;
  const fullWidth = Math.round(fullHeight * 3.13);

  return (
    <div className={cn("inline-flex flex-col select-none", className)}>
      {variant === "sidebar" ? (
        <Image
          src="/images/sento-logo-full-dark.png"
          alt="Sento"
          width={fullWidth}
          height={fullHeight}
          priority
          className="h-auto shrink-0 object-contain"
          style={{ height: fullHeight, width: "auto" }}
        />
      ) : (
        <>
          <Image
            src="/images/sento-logo-full-light.png"
            alt="Sento"
            width={fullWidth}
            height={fullHeight}
            priority
            className="h-auto shrink-0 object-contain dark:hidden"
            style={{ height: fullHeight, width: "auto" }}
          />
          <Image
            src="/images/sento-logo-full-dark.png"
            alt="Sento"
            width={fullWidth}
            height={fullHeight}
            priority
            className="hidden h-auto shrink-0 object-contain dark:block"
            style={{ height: fullHeight, width: "auto" }}
          />
        </>
      )}

      {showTagline ? (
        <span
          className={cn(
            "mt-1 truncate text-[11px] font-medium leading-none tracking-wide",
            subtitleColor
          )}
        >
          Every Centavo Counts.
        </span>
      ) : null}
    </div>
  );
}
