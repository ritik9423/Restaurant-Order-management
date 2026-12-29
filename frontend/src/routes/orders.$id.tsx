import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Lock, MessageSquarePlus, PackageCheck, Pencil, Phone, SearchX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell, type ShellCtx } from "@/components/app-shell";
import { ElapsedPill, StatusBadge, TypeTag } from "@/components/order-bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dateTime, initials, money, STATUS_LABEL } from "@/lib/format";
import { computeLate, nextStatus, STATUS_FLOW, type OrderStatus } from "@/lib/order-rules";
import { api, errorMessage, type Order } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Order #${params.id} — Order Board` },
      { name: "description", content: "Order status, items, total and notes." },
      { property: "og:title", content: `Order #${params.id} — Order Board` },
      { property: "og:description", content: "Order status, items, total and notes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { id } = Route.useParams();
  return (
    <AppShell>
      {(ctx) => {
        const order = ctx.db.orders.find((o) => String(o.id) === id);
        return (
          <>
            <Link to="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Orders
            </Link>
            {order ? (
              <Detail order={order} ctx={ctx} />
            ) : (
              <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-16 text-center">
                <SearchX className="mx-auto size-8 text-muted-foreground/60" />
                <h1 className="mt-3 text-xl font-semibold">Order not found</h1>
                <p className="mt-1 text-sm text-muted-foreground">There is no order #{id}.</p>
              </div>
            )}
          </>
        );
      }}
    </AppShell>
  );
}

const ACTION_LABEL: Record<OrderStatus, string> = {
  PLACED: "",
  PREPARING: "Approve & start preparing",
  READY: "Mark as ready",
  HANDED_OVER: "Hand over",
};

function Detail({ order, ctx }: { order: Order; ctx: ShellCtx }) {
  const { db, user, now } = ctx;
  const late = computeLate(order, now);
  const next = nextStatus(order.status);
  const isManager = user.role === "MANAGER";
  const blocked = next === "PREPARING" && !isManager;
  const [handover, setHandover] = useState(false);
  const [editTotal, setEditTotal] = useState(false);
  const userName = (uid: number) => db.users.find((u) => u.id === uid)?.name ?? order.createdByName ?? "Unknown";

  async function advance() {
    if (!next) return;
    if (next === "HANDED_OVER") {
      setHandover(true);
      return;
    }
    try {
      await api.advanceStatus(order.id, next);
      toast.success(`Order #${order.id} is now ${STATUS_LABEL[next].toLowerCase()}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-primary">Order #{order.id}</p>
          <h1 className="mt-1.5 truncate text-3xl font-semibold sm:text-4xl">{order.customerName}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <TypeTag type={order.orderType} />
            <a href={`tel:${order.customerPhone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
              <Phone className="size-3.5" /> {order.customerPhone}
            </a>
            <span className="text-xs text-muted-foreground">Placed {dateTime(order.placedAt)} by {order.createdByName}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <ElapsedPill late={late} status={order.status} />
        </div>
      </div>

      <section className="mt-6 rounded-2xl border bg-card p-5 shadow-card sm:p-6">
        <Stepper status={order.status} />
        <div className="mt-6 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          {next ? (
            <>
              <p className="text-sm text-muted-foreground">
                {blocked ? (
                  <span className="inline-flex items-center gap-2">
                    <Lock className="size-4 shrink-0" /> Waiting for a manager to approve preparation.
                  </span>
                ) : (
                  <>
                    Next step: <span className="font-semibold text-foreground">{STATUS_LABEL[next]}</span>
                  </>
                )}
              </p>
              <Button variant="brand" size="xl" disabled={blocked} onClick={advance} className="w-full sm:w-auto">
                {ACTION_LABEL[next]} <ArrowRight />
              </Button>
            </>
          ) : (
            <p className="inline-flex items-center gap-2 text-sm">
              <PackageCheck className="size-5 shrink-0 text-status-ready" />
              <span>
                Handed over to <span className="font-semibold">{order.receivedBy}</span> · {dateTime(order.updatedAt)}
              </span>
            </p>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-2xl border bg-card shadow-card lg:self-start">
          <header className="border-b px-5 py-4">
            <h2 className="text-lg font-semibold">Items</h2>
          </header>
          <ul className="divide-y">
            {order.items.map((i) => (
              <li key={i.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-secondary font-mono text-sm font-semibold tabular">{i.quantity}×</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{i.itemName}</span>
                  <span className="font-mono text-xs text-muted-foreground">{money(i.unitPrice)} each</span>
                </span>
                <span className="font-mono text-sm tabular">{money(i.quantity * i.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3 border-t bg-secondary/50 px-5 py-4">
            <div>
              <p className="text-xs text-muted-foreground">Total amount</p>
              <p className="font-display text-3xl font-semibold tabular" data-testid="order-total">
                {money(order.totalAmount)}
              </p>
            </div>
            {isManager ? (
              <Button variant="outline" onClick={() => setEditTotal(true)}>
                <Pencil /> Edit total
              </Button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3.5" /> Manager only
              </span>
            )}
          </div>
        </section>

        <Notes order={order} userName={userName} />
      </div>

      <HandoverDialog open={handover} onOpenChange={setHandover} order={order} />
      <TotalDialog open={editTotal} onOpenChange={setEditTotal} order={order} />
    </>
  );
}

function Stepper({ status }: { status: OrderStatus }) {
  const current = STATUS_FLOW.indexOf(status);
  const pct = (current / (STATUS_FLOW.length - 1)) * 100;
  return (
    <ol aria-label="Order progress" className="relative grid grid-cols-4">
      <div className="absolute left-[12.5%] right-[12.5%] top-4 h-1 -translate-y-1/2 rounded-full bg-secondary">
        <motion.div
          className="h-full rounded-full bg-gradient-primary"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
      {STATUS_FLOW.map((s, i) => {
        const done = i < current || status === "HANDED_OVER";
        const active = i === current && !done;
        return (
          <li key={s} aria-current={i === current ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
            <motion.span
              initial={false}
              animate={{ scale: active ? 1.15 : 1 }}
              className={cn(
                "relative z-10 flex size-8 items-center justify-center rounded-full border-2 font-mono text-xs font-bold",
                done && "border-transparent bg-gradient-primary text-primary-foreground",
                active && "border-primary bg-card text-primary shadow-glow",
                !done && !active && "border-border bg-card text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" /> : i + 1}
            </motion.span>
            <span className={cn("text-[11px] font-semibold leading-tight sm:text-sm", i <= current ? "text-foreground" : "text-muted-foreground")}>
              {STATUS_LABEL[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Notes({ order, userName }: { order: Order; userName: (id: number) => string }) {
  const [body, setBody] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.addNote(order.id, body);
      setBody("");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card lg:self-start">
      <header className="flex items-center justify-between border-b px-5 py-4">
        <h2 className="text-lg font-semibold">Notes</h2>
        <span className="font-mono text-xs text-muted-foreground">{order.notes.length}</span>
      </header>
      <ul className="space-y-4 p-5" data-testid="notes">
        {order.notes.length === 0 && <li className="py-4 text-center text-sm text-muted-foreground">No notes yet.</li>}
        <AnimatePresence initial={false}>
          {order.notes.map((n) => (
            <motion.li key={n.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                {initials(n.authorName || userName(n.authorId))}
              </span>
              <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-secondary px-3.5 py-2.5">
                <p className="flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className="font-semibold">{n.authorName || userName(n.authorId)}</span>
                  <time className="text-muted-foreground">{dateTime(n.createdAt)}</time>
                </p>
                <p className="mt-1 text-sm break-words whitespace-pre-wrap">{n.body}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <form onSubmit={submit} className="border-t p-4">
        <Label htmlFor="note" className="sr-only">
          Add a note
        </Label>
        <Textarea id="note" rows={2} maxLength={500} placeholder="Add a note for the team…" value={body} onChange={(e) => setBody(e.target.value)} className="resize-none rounded-xl" />
        <div className="mt-3 flex justify-end">
          <Button type="submit" disabled={!body.trim()}>
            <MessageSquarePlus /> Add note
          </Button>
        </div>
      </form>
    </section>
  );
}

function HandoverDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.advanceStatus(order.id, "HANDED_OVER", name);
      toast.success(`Order #${order.id} handed over`);
      onOpenChange(false);
      setName("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
        <form onSubmit={submit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Hand over order #{order.id}</DialogTitle>
            <DialogDescription>Record who received it. This can't be undone.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="receivedBy">Received by</Label>
            <Input
              id="receivedBy"
              autoFocus
              className="h-11"
              maxLength={80}
              placeholder="Recipient's name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
            />
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand">
              Confirm handover
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TotalDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order }) {
  const [value, setValue] = useState(String(order.totalAmount));
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.updateTotal(order.id, value.trim() === "" ? Number.NaN : Number(value));
      toast.success("Total updated");
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setValue(String(order.totalAmount));
          setError(null);
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
        <form onSubmit={submit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Edit total amount</DialogTitle>
            <DialogDescription>Managers can adjust the total for discounts or corrections.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="total">Total amount (₹)</Label>
            <Input
              id="total"
              autoFocus
              className="h-11 font-mono"
              inputMode="decimal"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
            />
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand">
              Save total
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
