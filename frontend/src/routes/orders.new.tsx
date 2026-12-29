import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell, PageHeader, type ShellCtx } from "@/components/app-shell";
import { TYPE_ICON } from "@/components/order-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { money, TYPE_LABEL } from "@/lib/format";
import { LATE_LIMIT_MINUTES, ORDER_TYPES, type OrderType } from "@/lib/order-rules";
import { api, errorMessage } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders/new")({
  head: () => ({
    meta: [
      { title: "New order — Order Board" },
      { name: "description", content: "Create a dine-in, takeaway or delivery order with items and total." },
      { property: "og:title", content: "New order — Order Board" },
      { property: "og:description", content: "Create a dine-in, takeaway or delivery order with items and total." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(ctx) => <NewOrder {...ctx} />}</AppShell>,
});

interface Line {
  key: string;
  menuItemId: number | null;
  itemName: string;
  unitPrice: number;
  quantity: number;
}

function NewOrder({ db }: ShellCtx) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<OrderType>("DINE_IN");
  const [lines, setLines] = useState<Line[]>([]);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
  const qtyOf = (menuItemId: number) => lines.find((l) => l.menuItemId === menuItemId)?.quantity ?? 0;

  function bump(key: string, delta: number) {
    setLines((ls) =>
      ls.map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0),
    );
  }

  function addMenu(id: number, itemName: string, unitPrice: number) {
    setError(null);
    setLines((ls) =>
      ls.some((l) => l.menuItemId === id)
        ? ls.map((l) => (l.menuItemId === id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...ls, { key: `m${id}`, menuItemId: id, itemName, unitPrice, quantity: 1 }],
    );
  }

  function addCustom() {
    const price = Number(customPrice);
    if (!customName.trim() || !Number.isFinite(price) || price <= 0) {
      setError("Give the custom item a name and a price above zero.");
      return;
    }
    setError(null);
    setLines((ls) => [
      ...ls,
      { key: `c${ls.length}-${customName}`, menuItemId: null, itemName: customName.trim(), unitPrice: price, quantity: 1 },
    ]);
    setCustomName("");
    setCustomPrice("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const order = await api.createOrder({
        customerName: name,
        customerPhone: phone,
        orderType: type,
        items: lines.map(({ menuItemId, itemName, quantity, unitPrice }) => ({ menuItemId, itemName, quantity, unitPrice })),
      });
      toast.success(`Order #${order.id} placed`);
      void navigate({ to: "/orders/$id", params: { id: String(order.id) } });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <Link to="/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <PageHeader eyebrow="New order" title="Take an order" description="Starts as Placed. A manager approves preparation." />

      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl border bg-card p-5 shadow-card">
            <h2 className="text-lg font-semibold">Customer</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cname">Customer name</Label>
                <Input id="cname" className="h-11" maxLength={80} placeholder="e.g. Rohan Mehta" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cphone">Phone</Label>
                <Input id="cphone" className="h-11" type="tel" inputMode="tel" maxLength={15} placeholder="e.g. 98200 11223" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-medium">Order type</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ORDER_TYPES.map((t) => {
                  const Icon = TYPE_ICON[t];
                  const on = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setType(t)}
                      className={cn(
                        "flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-3 text-sm font-semibold transition-all",
                        on ? "border-primary bg-accent text-accent-foreground shadow-card" : "bg-background text-muted-foreground hover:border-foreground/30",
                      )}
                    >
                      <Icon className={cn("size-5", on && "text-primary")} />
                      {TYPE_LABEL[t]}
                      <span className="font-mono text-[11px] font-normal opacity-70">{LATE_LIMIT_MINUTES[t]} min</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-card">
            <h2 className="text-lg font-semibold">Items</h2>
            <p className="text-xs text-muted-foreground">Tap to add from the menu.</p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {db.menu.map((m) => {
                const q = qtyOf(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => addMenu(m.id, m.name, m.price)}
                    className={cn(
                      "relative cursor-pointer rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-card",
                      q > 0 ? "border-primary bg-accent" : "bg-background",
                    )}
                  >
                    <span className="block truncate text-sm font-semibold">{m.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">{money(m.price)}</span>
                    {q > 0 && (
                      <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-gradient-primary font-mono text-xs font-bold text-primary-foreground">
                        {q}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 border-t pt-4">
              <p className="mb-2 text-sm font-medium">Something off-menu?</p>
              <div className="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2">
                <Input aria-label="Custom item name" placeholder="Item name" maxLength={60} value={customName} onChange={(e) => setCustomName(e.target.value)} />
                <Input aria-label="Custom item price" placeholder="₹ Price" inputMode="decimal" value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} />
                <Button type="button" variant="outline" onClick={addCustom}>
                  Add
                </Button>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <section className="overflow-hidden rounded-2xl border bg-card shadow-lift">
            <header className="flex items-center gap-2 border-b px-5 py-4">
              <ShoppingBasket className="size-4.5 text-primary" />
              <h2 className="text-lg font-semibold">Order summary</h2>
            </header>
            {lines.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No items yet.</p>
            ) : (
              <ul className="divide-y">
                <AnimatePresence initial={false}>
                  {lines.map((l) => (
                    <motion.li
                      key={l.key}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{l.itemName}</p>
                          <p className="font-mono text-xs text-muted-foreground tabular">{money(l.unitPrice * l.quantity)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 rounded-full border bg-background p-0.5">
                          <button type="button" aria-label={`Remove one ${l.itemName}`} onClick={() => bump(l.key, -1)} className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-secondary">
                            {l.quantity === 1 ? <Trash2 className="size-3.5 text-destructive" /> : <Minus className="size-3.5" />}
                          </button>
                          <span className="w-5 text-center font-mono text-sm font-semibold tabular">{l.quantity}</span>
                          <button type="button" aria-label={`Add one ${l.itemName}`} onClick={() => bump(l.key, 1)} className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-secondary">
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
            <div className="border-t bg-secondary/50 p-5">
              <div className="flex items-end justify-between">
                <span className="text-sm text-muted-foreground">Total amount</span>
                <span className="font-display text-3xl font-semibold tabular" data-testid="new-total">
                  {money(total)}
                </span>
              </div>
              {error && (
                <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" variant="brand" size="xl" className="mt-4 w-full">
                Place order
              </Button>
            </div>
          </section>
        </aside>
      </form>
    </>
  );
}
