"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { NotificationItemDTO } from "@/lib/services/notifications";
import { cn } from "@/lib/utils";

const READ_STORAGE_KEY = "sento:read-notifications";
const READ_EVENT = "sento:notifications-read-change";

function subscribeReadState(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(READ_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(READ_EVENT, callback);
  };
}

function getReadRawSnapshot(): string {
  try {
    return window.localStorage.getItem(READ_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerReadRawSnapshot(): string {
  return "[]";
}

function persistReadIds(ids: string[]) {
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(READ_EVENT));
  } catch {
    // Ignore storage errors
  }
}

interface NotificationsMenuProps {
  notifications: NotificationItemDTO[];
}

export function NotificationsMenu({ notifications }: NotificationsMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const readRaw = React.useSyncExternalStore(
    subscribeReadState,
    getReadRawSnapshot,
    getServerReadRawSnapshot
  );

  const readIds = React.useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(readRaw);
      return Array.isArray(parsed)
        ? parsed.filter((v): v is string => typeof v === "string")
        : [];
    } catch {
      return [];
    }
  }, [readRaw]);

  React.useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const handleMarkAllRead = () => {
    const allIds = Array.from(
      new Set([...readIds, ...notifications.map((n) => n.id)])
    );
    persistReadIds(allIds);
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="menu"
        title="Notifications"
        className="relative h-9 w-9"
      >
        <Bell
          className={cn(
            "h-4 w-4 transition-colors",
            unreadCount > 0 ? "text-primary" : "text-muted-foreground"
          )}
        />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-expense px-1 text-[10px] font-bold text-destructive-foreground ring-2 ring-card"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Financial notifications"
          className="clay-modal absolute right-0 top-12 z-50 w-[min(calc(100vw-2rem),22rem)] rounded-2xl border border-border bg-card p-3 text-card-foreground"
        >
          <div className="flex items-center justify-between border-b border-border/80 px-2 pb-2.5">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-foreground">Notifications</p>
              {unreadCount > 0 ? (
                <Badge variant="expense">{unreadCount} new</Badge>
              ) : null}
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-secondary cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark read
              </button>
            ) : null}
          </div>

          <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="clay-inset flex flex-col items-center rounded-xl bg-secondary/45 px-4 py-7 text-center">
                <span className="clay-pill mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-income-soft text-income">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-foreground">
                  All caught up
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  No budget warnings or overspending alerts for this month.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readIds.includes(item.id);
                const isDanger = item.severity === "danger";
                const isWarning = item.severity === "warning";

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      if (isUnread) {
                        persistReadIds([...readIds, item.id]);
                      }
                      setOpen(false);
                    }}
                    className={cn(
                      "group flex items-start gap-3 rounded-xl border p-2.5 transition-all",
                      isUnread
                        ? "border-border bg-secondary/55 hover:bg-secondary"
                        : "border-transparent hover:border-border/80 hover:bg-secondary/40"
                    )}
                  >
                    <span
                      className={cn(
                        "clay-pill mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                        isDanger
                          ? "bg-expense-soft text-expense"
                          : isWarning
                            ? "bg-warning-soft text-warning"
                            : "bg-income-soft text-income"
                      )}
                    >
                      {isDanger || isWarning ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Info className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                        <Badge
                          variant={
                            isDanger
                              ? "expense"
                              : isWarning
                                ? "warning"
                                : "income"
                          }
                          className="shrink-0 text-[10px]"
                        >
                          {item.badge}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>

                    <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </Link>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
