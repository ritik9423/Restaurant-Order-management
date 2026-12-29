import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Flame, Plus, Search, SearchX, X } from "lucide-react";
import { motion } from "motion/react";

import { AppShell, PageHeader, type ShellCtx } from "@/components/app-shell";
import { ElapsedPill, StatusBadge, TypeTag } from "@/components/order-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { money, STATUS_LABEL, timeOfDay, TYPE_LABEL } from "@/lib/format";
import { computeLate, ORDER_TYPES, STATUS_FLOW, type OrderStatus, type OrderType } from "@/lib/order-rules";
import { cn } from "@/lib/utils";

interface OrdersSearch {
  q?: string;
  status?: OrderStatus;
  type?: OrderType;
  late?: boolean;
}

export const Route = createFileRoute("/orders/")({
  validateSearch: (search: Record<string, unknown>): OrdersSearch => {
    const out: OrdersSearch = {};
    const q = search["q"];
    const status = search["status"];
    const type = search["type"];
    if (typeof q === "string" && q) out.q = q;
    const s = STATUS_FLOW.find((x) => x === status);
    if (s) out.status = s;
    const t = ORDER_TYPES.find((x) => x === type);
    if (t) out.type = t;
    if (search["late"] === true || search["late"] === "true") out.late = true;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Orders — Order Board" },
      { name: "description", content: "Search orders by customer and filter by status or order type. Late orders are flagged." },
      { property: "og:title", content: "Orders — Order Board" },
      { property: "og:description", content: "Search orders by customer and filter by status or order type. Late orders are flagged." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(ctx) => <Orders {...ctx} />}</AppShell>,
});

function Orders({ db, now }: ShellCtx) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = search.q ?? "";

  const set = (patch: Partial<Record<keyof OrdersSearch, string | boolean | undefined>>) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const merged: Record<string, unknown> = { ...prev, ...patch };
        const next: OrdersSearch = {};
        if (typeof merged["q"] === "string" && merged["q"]) next.q = merged["q"];
        const s = STATUS_FLOW.find((x) => x === merged["status"]);
        if (s) next.status = s;
        const t = ORDER_TYPES.find((x) => x === merged["type"]);
        if (t) next.type = t;
        if (merged["late"] === true) next.late = true;
        return next;
      },
    });

  const needle = q.trim().toLowerCase();
  const rows = db.orders
    .map((o) => ({ o, late: computeLate(o, now) }))
    .filter(({ o, late }) => {
      if (needle && !o.customerName.toLowerCase().includes(needle)) return false;
      if (search.status && o.status !== search.status) return false;
      if (search.type && o.orderType !== search.type) return false;
      if (search.late && !late.isLate) return false;
      return true;
    })
    .sort((a, b) => Number(b.late.isLate) - Number(a.late.isLate) || b.o.placedAt - a.o.placedAt);

  const hasFilters = Boolean(needle || search.status || search.type || search.late);

  return (
    <>
      <PageHeader
        eyebrow="Order list"
        title="Orders"
        description="Search by customer, narrow by status or type. Late orders float to the top."
        action={
          <Button asChild variant="brand" size="xl">
            <Link to="/orders/new">
              <Plus /> New order
            </Link>
          </Button>
        }
      />

      <div className="rounded-2xl border bg-card p-3 shadow-card sm:p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search by customer name"
            placeholder="Search by customer name"
            className="h-11 rounded-xl pl-10"
            value={q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>
        <div className="mt-3 space-y-2.5">
          <ChipRow label="Status">
            <Chip active={!search.status} onClick={() => set({ status: undefined })}>
              All
            </Chip>
            {STATUS_FLOW.map((s) => (
              <Chip key={s} active={search.status === s} onClick={() => set({ status: search.status === s ? undefined : s })}>
                {STATUS_LABEL[s]}
              </Chip>
            ))}
          </ChipRow>
          <ChipRow label="Type">
            <Chip active={!search.type} onClick={() => set({ type: undefined })}>
              All
            </Chip>
            {ORDER_TYPES.map((t) => (
              <Chip key={t} active={search.type === t} onClick={() => set({ type: search.type === t ? undefined : t })}>
                {TYPE_LABEL[t]}
              </Chip>
            ))}
            <Chip active={Boolean(search.late)} tone="late" onClick={() => set({ late: search.late ? undefined : true })}>
              <Flame className="size-3.5" /> Late only
            </Chip>
          </ChipRow>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between px-1 text-sm text-muted-foreground">
        <p>
          <span className="font-semibold text-foreground tabular" data-testid="result-count">
            {rows.length}
          </span>{" "}
          {rows.length === 1 ? "order" : "orders"}
        </p>
        {hasFilters && (
          <Link to="/orders" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
            <X className="size-3.5" /> Clear filters
          </Link>
        )}
      </div>

      <ul className="mt-3 space-y-3">
          {rows.map(({ o, late }) => (
            <motion.li
              key={o.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Link
                to="/orders/$id"
                params={{ id: String(o.id) }}
                data-testid="order-row"
                className={cn(
                  "group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift sm:px-5",
                  late.isLate && "border-late/40",
                )}
              >
                {late.isLate && <span className="absolute inset-y-0 left-0 w-1 bg-late" />}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium text-muted-foreground">#{o.id}</span>
                    <TypeTag type={o.orderType} />
                  </div>
                  <p className="mt-1 truncate text-base font-semibold sm:text-lg">{o.customerName}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <StatusBadge status={o.status} />
                    <ElapsedPill late={late} status={o.status} />
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-right">
                  <div>
                    <p className="font-display text-lg font-semibold tabular">{money(o.totalAmount)}</p>
                    <p className="text-xs text-muted-foreground">{timeOfDay(o.placedAt)}</p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            </motion.li>
          ))}
      </ul>

      {rows.length === 0 && (
        <div className="mt-3 rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
          <SearchX className="mx-auto size-8 text-muted-foreground/60" />
          <p className="mt-3 font-semibold">No orders match</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different name or clear the filters.</p>
        </div>
      )}
    </>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 shrink-0 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <div role="group" aria-label={label} className="-mr-3 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-3 [scrollbar-width:none]">
        {children}
      </div>
    </div>
  );
}

function Chip({ active, tone, onClick, children }: { active: boolean; tone?: "late"; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? tone === "late"
            ? "border-late bg-late text-destructive-foreground"
            : "border-foreground bg-foreground text-background"
          : "bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
