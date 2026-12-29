import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Flame, ShieldCheck, Timer, UserPlus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/order-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, currentUser, errorMessage, useDb } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Order Board" },
      { name: "description", content: "Sign in to Order Board as a manager or counter staff." },
      { property: "og:title", content: "Sign in — Order Board" },
      { property: "og:description", content: "Sign in to Order Board as a manager or counter staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AuthScreen initialMode="login" />,
});

const DEMO = [
  { label: "Manager", name: "Ananya Sharma", email: "manager@orderboard.local", password: "Manager@123" },
  { label: "Counter staff", name: "Rohan Verma", email: "staff1@orderboard.local", password: "Staff@123" },
  { label: "Counter staff", name: "Priya Nair", email: "staff2@orderboard.local", password: "Staff@123" },
];

const POINTS = [
  { icon: Timer, title: "Every order on the clock", body: "Dine-in 20 min, takeaway 30, delivery 45, bulk 90. Late ones light up." },
  { icon: ShieldCheck, title: "Roles that hold", body: "Managers approve preparation and totals. Counter staff run the pass." },
  { icon: Flame, title: "No skipped steps", body: "Placed, preparing, ready, handed over — always in that order." },
];

export function AuthScreen({ initialMode }: { initialMode: "login" | "signup" }) {
  const db = useDb();
  const navigate = useNavigate();
  const signedIn = currentUser(db) !== null;
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    if (signedIn) void navigate({ to: "/" });
  }, [signedIn, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Full name is required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await api.login(email, password);
      } else {
        const user = await api.register(name, email, password);
        toast.success(`Welcome, ${user.name}! Account created as Counter staff.`);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-ink p-12 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-gradient-primary opacity-25 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <Logo />
          <span className="font-display text-xl font-semibold">Order Board</span>
        </div>
        <div className="relative">
          <h1 className="max-w-md text-5xl font-semibold leading-[1.05] text-balance">
            From the first ticket to the last handover.
          </h1>
          <ul className="mt-10 space-y-5">
            {POINTS.map((p, i) => (
              <motion.li
                key={p.title}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.1 }}
                className="flex max-w-md gap-4"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent text-primary-glow">
                  <p.icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-sm text-sidebar-foreground/65">{p.body}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="relative font-mono text-xs text-sidebar-foreground/45">Restaurant Order Board · MySQL 8.0 &amp; Spring Boot</p>
      </section>

      <section className="flex items-center justify-center bg-grain px-4 py-10 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-lift sm:p-9"
        >
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <Logo />
            <span className="font-display text-xl font-semibold">Order Board</span>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-secondary p-1" role="tablist" aria-label="Authentication mode">
            <Link
              to="/login"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={cn(
                "rounded-xl py-2 text-center text-sm font-semibold transition-all",
                mode === "login"
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={cn(
                "rounded-xl py-2 text-center text-sm font-semibold transition-all",
                mode === "signup"
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sign up
            </Link>
          </div>

          <h2 className="text-3xl font-semibold">
            {mode === "login" ? "Welcome back" : "Create account"}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {mode === "login"
              ? "Sign in to start your shift."
              : "New staff accounts start as Counter staff."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <AnimatePresence initial={false}>
              {mode === "signup" && (
                <motion.div
                  key="name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1.5 pb-1">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Neha Verma"
                      className="h-11"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setError(null);
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete={mode === "login" ? "username" : "email"}
                placeholder="you@restaurant.com"
                className="h-11"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
                className="h-11"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
              />
            </div>

            <AnimatePresence initial={false}>
              {mode === "signup" && (
                <motion.div
                  key="confirm-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1.5 pb-1">
                    <Label htmlFor="confirmPassword">Confirm password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      className="h-11"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError(null);
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {error && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 overflow-hidden rounded-xl bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
                >
                  <AlertCircle className="size-4 shrink-0" />
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <Button type="submit" variant="brand" size="xl" className="w-full" disabled={!db || submitting}>
              {mode === "login" ? (
                <>
                  {submitting ? "Signing in..." : "Sign in"} <ArrowRight />
                </>
              ) : (
                <>
                  {submitting ? "Creating account..." : "Create account"} <UserPlus />
                </>
              )}
            </Button>
          </form>

          {mode === "login" ? (
            <div className="mt-8">
              <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Demo accounts — tap to fill
              </p>
              <div className="space-y-2">
                {DEMO.map((d) => (
                  <button
                    key={d.email}
                    type="button"
                    onClick={() => {
                      setEmail(d.email);
                      setPassword(d.password);
                      setError(null);
                    }}
                    className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-background px-3.5 py-2.5 text-left transition-colors hover:border-primary/50 hover:bg-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{d.name}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{d.email}</span>
                    </span>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                      {d.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-6 rounded-xl border border-dashed bg-background px-3.5 py-3 text-xs text-muted-foreground">
              For security, self-service signups are assigned the{" "}
              <span className="font-semibold text-foreground">Counter staff</span> role on the
              backend. Manager permissions require an existing manager account.
            </p>
          )}
        </motion.div>
      </section>
    </div>
  );
}
