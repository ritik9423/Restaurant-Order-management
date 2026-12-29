import { createFileRoute } from "@tanstack/react-router";
import { Lock, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell, PageHeader, type ShellCtx } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { money } from "@/lib/format";
import { api, errorMessage } from "@/lib/store";

export const Route = createFileRoute("/menu")({
  head: () => ({
    meta: [
      { title: "Menu — Order Board" },
      { name: "description", content: "Add menu items and see how often each one has been ordered." },
      { property: "og:title", content: "Menu — Order Board" },
      { property: "og:description", content: "Add menu items and see how often each one has been ordered." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(ctx) => <Menu {...ctx} />}</AppShell>,
});

function Menu({ db, user }: ShellCtx) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (user.role !== "MANAGER") {
    return (
      <div className="rounded-2xl border border-dashed bg-card/60 px-6 py-16 text-center">
        <Lock className="mx-auto size-8 text-muted-foreground/60" />
        <h1 className="mt-3 text-xl font-semibold">Managers only</h1>
        <p className="mt-1 text-sm text-muted-foreground">Ask a manager to make changes to the menu.</p>
      </div>
    );
  }

  const rows = db.menu
    .map((m) => ({ m, n: m.orderCount }))
    .sort((a, b) => b.n - a.n || a.m.name.localeCompare(b.m.name));
  const max = Math.max(1, ...rows.map((r) => r.n));

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.addMenuItem(name, Number(price));
      toast.success(`${name.trim()} added to the menu`);
      setName("");
      setPrice("");
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader eyebrow="Menu" title="Menu items" description="What's on offer, ranked by how often it has been ordered." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
          <ul className="divide-y">
            {rows.map(({ m, n }, i) => (
              <li key={m.id} className="px-5 py-3.5" data-testid="menu-row">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="font-mono text-sm tabular">{money(m.price)}</p>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <motion.div
                      className="h-full rounded-full bg-gradient-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${(n / max) * 100}%` }}
                      transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.03 }}
                    />
                  </div>
                  <span className="w-24 shrink-0 text-right font-mono text-xs text-muted-foreground tabular">ordered {n}×</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={submit} noValidate className="rounded-2xl border bg-card p-5 shadow-lift lg:sticky lg:top-8 lg:self-start">
          <h2 className="text-lg font-semibold">Add an item</h2>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mname">Name</Label>
              <Input id="mname" className="h-11" maxLength={60} placeholder="e.g. Tandoori Roti" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mprice">Price (₹)</Label>
              <Input id="mprice" className="h-11 font-mono" inputMode="decimal" placeholder="0" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" variant="brand" size="xl" className="w-full">
              <Plus /> Add to menu
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
