import { Bike, Boxes, Clock, Flame, ShoppingBag, UtensilsCrossed, type LucideIcon } from "lucide-react";

import { duration, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import type { LateInfo, OrderStatus, OrderType } from "@/lib/order-rules";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 5v2M4 18h16M6 18a6 6 0 0 1 12 0" />
      </svg>
    </span>
  );
}

export const STATUS_TONE: Record<OrderStatus, { text: string; bg: string; dot: string; border: string }> = {
  PLACED: { text: "text-status-placed", bg: "bg-status-placed/10", dot: "bg-status-placed", border: "border-status-placed/25" },
  PREPARING: { text: "text-status-preparing", bg: "bg-status-preparing/12", dot: "bg-status-preparing", border: "border-status-preparing/30" },
  READY: { text: "text-status-ready", bg: "bg-status-ready/10", dot: "bg-status-ready", border: "border-status-ready/25" },
  HANDED_OVER: { text: "text-status-done", bg: "bg-status-done/10", dot: "bg-status-done", border: "border-status-done/20" },
};

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const t = STATUS_TONE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", t.text, t.bg, t.border, className)}>
      <span className={cn("size-1.5 rounded-full", t.dot)} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export const TYPE_ICON: Record<OrderType, LucideIcon> = {
  DINE_IN: UtensilsCrossed,
  TAKEAWAY: ShoppingBag,
  DELIVERY: Bike,
  BULK: Boxes,
};

export function TypeTag({ type, className }: { type: OrderType; className?: string }) {
  const Icon = TYPE_ICON[type];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground", className)}>
      <Icon className="size-3.5" />
      {TYPE_LABEL[type]}
    </span>
  );
}

export function ElapsedPill({ late, status, className }: { late: LateInfo; status: OrderStatus; className?: string }) {
  const waiting = status === "PLACED" || status === "PREPARING";
  if (late.isLate) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-late px-2.5 py-1 font-mono text-xs font-semibold text-destructive-foreground tabular", className)}>
        <Flame className="size-3.5" />
        Late · {duration(late.minutesElapsed)}
        <span className="opacity-75">/ {late.limitMinutes}m</span>
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-mono text-xs font-medium text-muted-foreground tabular", className)}>
      <Clock className="size-3.5" />
      {duration(late.minutesElapsed)}
      {waiting && <span className="opacity-70">/ {late.limitMinutes}m</span>}
    </span>
  );
}
