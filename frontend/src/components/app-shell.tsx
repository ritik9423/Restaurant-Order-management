import { Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, LayoutDashboard, LogOut, Plus, RotateCcw, UtensilsCrossed } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/order-bits";
import { initials } from "@/lib/format";
import { api, currentUser, useDb, useNow, type Db, type User } from "@/lib/store";
import { cn } from "@/lib/utils";

export interface ShellCtx {
  db: Db;
  user: User;
  now: number;
}

const NAV = [
  { to: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard, managerOnly: false },
  { to: "/orders", label: "Orders", short: "Orders", icon: ClipboardList, managerOnly: false },
  { to: "/orders/new", label: "New order", short: "New", icon: Plus, managerOnly: false },
  { to: "/menu", label: "Menu", short: "Menu", icon: UtensilsCrossed, managerOnly: true },
] as const;

export function AppShell({ children }: { children: (ctx: ShellCtx) => ReactNode }) {
  const db = useDb();
  const now = useNow();
  const user = currentUser(db);
  const navigate = useNavigate();
  const signedOut = db !== null && !db.loading && user === null;

  useEffect(() => {
    if (signedOut) void navigate({ to: "/login" });
  }, [signedOut, navigate]);

  if (!db || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Logo className="size-12 animate-pulse" />
      </div>
    );
  }

  const nav = NAV.filter((n) => !n.managerOnly || user.role === "MANAGER");
  const roleLabel = user.role === "MANAGER" ? "Manager" : "Counter staff";

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-gradient-ink p-4 text-sidebar-foreground lg:flex">
        <Link to="/" className="flex items-center gap-3 px-2 py-3">
          <Logo />
          <span className="font-display text-lg font-semibold tracking-tight">Order Board</span>
        </Link>
        <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Main">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-primary-glow" }}
            >
              <n.icon className="size-4.5" />
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => {
            void api.refresh().then(() => toast.success("Synced with backend"));
          }}
          className="mb-3 flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs text-sidebar-foreground/55 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <RotateCcw className="size-3.5" /> Refresh orders
        </button>
        <div className="flex items-center gap-3 rounded-2xl border border-sidebar-border bg-sidebar-accent/60 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-xs font-bold text-primary-foreground">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{roleLabel}</p>
          </div>
          <button
            type="button"
            aria-label="Sign out"
            onClick={() => api.logout()}
            className="cursor-pointer rounded-lg p-2 text-sidebar-foreground/60 transition-colors hover:bg-sidebar hover:text-sidebar-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Logo className="size-8 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold leading-tight">Order Board</p>
          <p className="truncate text-xs text-muted-foreground">
            {user.name} · {roleLabel}
          </p>
        </div>
        <button
          type="button"
          aria-label="Sign out"
          onClick={() => api.logout()}
          className="cursor-pointer rounded-lg border bg-card p-2 text-muted-foreground"
        >
          <LogOut className="size-4" />
        </button>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10"
      >
        {children({ db, user, now })}
      </motion.main>

      {/* Mobile tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-3 z-30 flex items-stretch justify-around rounded-2xl bg-gradient-ink p-1.5 text-sidebar-foreground shadow-lift lg:hidden"
      >
        {nav.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: true }}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[11px] font-medium text-sidebar-foreground/60 transition-colors",
            )}
            activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground [&_svg]:text-primary-glow" }}
          >
            <n.icon className="size-5" />
            {n.short}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-primary">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
