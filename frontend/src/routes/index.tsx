import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, ChefHat, Flame, PackageCheck, Plus, Receipt, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";

import { AppShell, PageHeader, type ShellCtx } from "@/components/app-shell";
import { ElapsedPill, StatusBadge, STATUS_TONE, TYPE_ICON, TypeTag } from "@/components/order-bits";
import { Button } from "@/components/ui/button";
import { money, STATUS_LABEL, TYPE_LABEL } from "@/lib/format";
import { computeLate, ORDER_TYPES, STATUS_FLOW, type OrderStatus } from "@/lib/order-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Order Board" },
      { name: "description", content: "Live counts of placed, preparing, ready and handed-over orders, with late alerts." },
      { property: "og:title", content: "Dashboard — Order Board" },
      { property: "og:description", content: "Live counts of placed, preparing, ready and handed-over orders, with late alerts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(ctx) => <Dashboard {...ctx} />}</AppShell>,
});

const STATUS_ICON: Record<OrderStatus, LucideIcon> = {
  PLACED: Receipt,
  PREPARING: ChefHat,
  READY: CheckCircle2,
  HANDED_OVER: PackageCheck,
};

function Dashboard({ db, user, now }: ShellCtx) {
  const rows = db.orders.map((o) => ({ o, late: computeLate(o, now) }));
  const lateRows = rows.filter((r) => r.late.isLate).sort((a, b) => b.late.minutesElapsed - a.late.minutesElapsed);
  const active = rows
    .filter((r) => r.o.status !== "HANDED_OVER" && !r.late.isLate)
    .sort((a, b) => a.o.placedAt - b.o.placedAt);
  const open = rows.filter((r) => r.o.status !== "HANDED_OVER");
  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting}, ${user.name.split(" ")[0] ?? ""}`}
        description={`${open.length} open orders on the board right now.`}
        action={
          <Button asChild variant="brand" size="xl">
            <Link to="/orders/new">
              <Plus /> New order
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {STATUS_FLOW.map((s, i) => {
          const Icon = STATUS_ICON[s];
          const tone = STATUS_TONE[s];
          const count = db.orders.filter((o) => o.status === s).length;
          return (
            <motion.div key={s} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link
                to="/orders"
                search={{ status: s }}
                className="group block rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className={cn("flex size-9 items-center justify-center rounded-xl", tone.bg, tone.text)}>
                    <Icon className="size-4.5" />
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground/50 transition-colors group-hover:text-foreground" />
                </div>
                <p className="mt-4 font-display text-4xl font-semibold tabular" data-testid={`count-${s}`}>
                  {count}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">{STATUS_LABEL[s]}</p>
              </Link>
            </motion.div>
          );
        })}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="col-span-2 lg:col-span-1"
        >
          <Link
            to="/orders"
            search={{ late: true }}
            className={cn(
              "group relative block h-full overflow-hidden rounded-2xl p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-5",
              lateRows.length > 0 ? "bg-late text-destructive-foreground" : "border bg-card",
            )}
          >
            <div className="flex items-center justify-between">
              <span className={cn("flex size-9 items-center justify-center rounded-xl", lateRows.length > 0 ? "bg-destructive-foreground/15" : "bg-secondary text-muted-foreground")}>
                <Flame className="size-4.5" />
              </span>
              <ArrowUpRight className="size-4 opacity-60" />
            </div>
            <p className="mt-4 font-display text-4xl font-semibold tabular" data-testid="count-LATE">
              {lateRows.length}
            </p>
            <p className={cn("mt-0.5 text-sm", lateRows.length > 0 ? "opacity-85" : "text-muted-foreground")}>Running late</p>
          </Link>
        </motion.div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Needs attention" hint="Past their time limit and not ready yet">
            {lateRows.length === 0 ? (
              <Empty text="Nothing is late. Nice work." />
            ) : (
              <ul className="divide-y">
                {lateRows.map(({ o, late }) => (
                  <OrderLine key={o.id} id={o.id} name={o.customerName}>
                    <TypeTag type={o.orderType} className="hidden sm:inline-flex" />
                    <ElapsedPill late={late} status={o.status} />
                  </OrderLine>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="On the board" hint="Open orders, oldest first">
            {active.length === 0 ? (
              <Empty text="No other open orders." />
            ) : (
              <ul className="divide-y">
                {active.map(({ o, late }) => (
                  <OrderLine key={o.id} id={o.id} name={o.customerName}>
                    <StatusBadge status={o.status} className="hidden sm:inline-flex" />
                    <ElapsedPill late={late} status={o.status} />
                  </OrderLine>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Open by type" hint="Where the load is">
            <div className="space-y-4 p-5">
              {ORDER_TYPES.map((t) => {
                const Icon = TYPE_ICON[t];
                const n = open.filter((r) => r.o.orderType === t).length;
                const pct = open.length === 0 ? 0 : (n / open.length) * 100;
                return (
                  <div key={t}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        <Icon className="size-4 text-muted-foreground" />
                        {TYPE_LABEL[t]}
                      </span>
                      <span className="font-mono text-muted-foreground tabular">{n}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <motion.div
                        className="h-full rounded-full bg-gradient-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="rounded-2xl bg-gradient-ink p-5 text-sidebar-foreground shadow-lift">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-sidebar-foreground/55">Open order value</p>
            <p className="mt-2 font-display text-4xl font-semibold tabular">
              {money(open.reduce((s, r) => s + r.o.totalAmount, 0))}
            </p>
            <p className="mt-1 text-sm text-sidebar-foreground/65">across {open.length} orders not yet handed over</p>
          </div>
        </div>
      </div>
    </>
  );
}

function Panel({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <header className="border-b px-5 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </header>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function OrderLine({ id, name, children }: { id: number; name: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        to="/orders/$id"
        params={{ id: String(id) }}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-accent/50"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold">{name}</span>
          <span className="font-mono text-xs text-muted-foreground">#{id}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">{children}</span>
      </Link>
    </li>
  );
}
