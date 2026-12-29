// Real REST API client backed by Spring Boot + Spring Security (JWT) + MySQL 8.0.
// Preserves the exact store interface used by all 6 screens.
import { useEffect, useState, useSyncExternalStore } from "react";

import { ApiError, type OrderStatus, type OrderType, type Role } from "./order-rules";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}
export interface OrderItem {
  id: number;
  menuItemId: number | null;
  itemName: string;
  quantity: number;
  unitPrice: number;
}
export interface OrderNote {
  id: number;
  authorId: number;
  authorName: string;
  body: string;
  createdAt: number;
}
export interface Order {
  id: number;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  status: OrderStatus;
  totalAmount: number;
  receivedBy: string | null;
  placedAt: number;
  updatedAt: number;
  createdById: number;
  createdByName: string;
  items: OrderItem[];
  notes: OrderNote[];
}
export interface MenuItem {
  id: number;
  name: string;
  price: number;
  orderCount: number;
  createdAt: number;
}
export interface Db {
  users: User[];
  orders: Order[];
  menu: MenuItem[];
  sessionUserId: number | null;
  sessionUser: User | null;
  loading: boolean;
  error: string | null;
}

const TOKEN_KEY = "orderboard:jwt";
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || "http://localhost:8080").replace(
  /\/+$/,
  "",
);

interface BackendUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}
interface BackendOrderSummary {
  id: number;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  status: OrderStatus;
  totalAmount: number;
  receivedBy: string | null;
  placedAt: string;
  updatedAt: string;
  createdByName: string;
}
interface BackendOrderDetail extends BackendOrderSummary {
  items: {
    id: number;
    menuItemId: number | null;
    itemName: string;
    quantity: number;
    unitPrice: number;
  }[];
  notes: {
    id: number;
    authorId: number;
    authorName: string;
    authorRole: Role;
    body: string;
    createdAt: string;
  }[];
}
interface BackendMenuItem {
  id: number;
  name: string;
  price: number;
  orderCount: number;
  createdAt: string;
}

function toOrder(d: BackendOrderDetail): Order {
  return {
    id: d.id,
    customerName: d.customerName,
    customerPhone: d.customerPhone,
    orderType: d.orderType,
    status: d.status,
    totalAmount: Number(d.totalAmount),
    receivedBy: d.receivedBy,
    placedAt: Date.parse(d.placedAt) || Date.now(),
    updatedAt: Date.parse(d.updatedAt) || Date.now(),
    createdById: 0,
    createdByName: d.createdByName,
    items: (d.items ?? []).map((i) => ({
      id: i.id,
      menuItemId: i.menuItemId ?? null,
      itemName: i.itemName,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
    })),
    notes: (d.notes ?? []).map((n) => ({
      id: n.id,
      authorId: n.authorId,
      authorName: n.authorName,
      body: n.body,
      createdAt: Date.parse(n.createdAt) || Date.now(),
    })),
  };
}

function toMenu(m: BackendMenuItem): MenuItem {
  return {
    id: m.id,
    name: m.name,
    price: Number(m.price),
    orderCount: m.orderCount ?? 0,
    createdAt: Date.parse(m.createdAt) || Date.now(),
  };
}

function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function http<T>(path: string, init: RequestInit = {}, skipAuthClear = false): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, `Cannot reach backend at ${API_BASE}. Make sure Spring Boot is running.`);
  }

  if (res.status === 401 && !skipAuthClear) {
    setToken(null);
    commit({ ...emptyDb(), loading: false });
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string; message?: string };
      if (data.error) msg = data.error;
      else if (data.message) msg = data.message;
    } catch {
      // keep default
    }
    throw new ApiError(res.status, msg);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function emptyDb(): Db {
  return {
    users: [],
    orders: [],
    menu: [],
    sessionUserId: null,
    sessionUser: null,
    loading: true,
    error: null,
  };
}

let db: Db | null = null;
let bootstrapped = false;
const listeners = new Set<() => void>();

function commit(next: Db) {
  db = next;
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function upsertOrder(order: Order) {
  const cur = db ?? emptyDb();
  const exists = cur.orders.some((o) => o.id === order.id);
  const orders = exists
    ? cur.orders.map((o) => (o.id === order.id ? order : o))
    : [order, ...cur.orders];
  commit({ ...cur, orders });
}

async function fetchAll(user: User) {
  const [summaries, menuItems] = await Promise.all([
    http<BackendOrderSummary[]>("/api/orders"),
    http<BackendMenuItem[]>("/api/menu"),
  ]);
  const details = await Promise.all(
    summaries.map((s) => http<BackendOrderDetail>(`/api/orders/${s.id}`)),
  );
  const userMap = new Map<number, User>();
  userMap.set(user.id, user);
  for (const d of details) {
    for (const n of d.notes ?? []) {
      if (!userMap.has(n.authorId)) {
        userMap.set(n.authorId, { id: n.authorId, name: n.authorName, email: "", role: n.authorRole });
      }
    }
  }
  commit({
    users: Array.from(userMap.values()),
    orders: details.map(toOrder),
    menu: menuItems.map(toMenu),
    sessionUserId: user.id,
    sessionUser: user,
    loading: false,
    error: null,
  });
}

function bootstrap() {
  if (bootstrapped || typeof window === "undefined") return;
  bootstrapped = true;
  const token = getToken();
  if (!token) {
    commit({ ...emptyDb(), loading: false });
    return;
  }
  commit({ ...emptyDb(), loading: true });
  http<BackendUser>("/api/auth/me", {}, true)
    .then((u) => fetchAll(u))
    .catch(() => {
      setToken(null);
      commit({ ...emptyDb(), loading: false });
    });
}

function load(): Db {
  if (!db) {
    db = emptyDb();
    bootstrap();
  }
  return db;
}

/** null while rendering on the server and during hydration. */
export function useDb(): Db | null {
  return useSyncExternalStore(subscribe, load, () => null);
}

export function useNow(intervalMs = 15000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function currentUser(d: Db | null): User | null {
  if (!d) return null;
  return d.sessionUser ?? null;
}

export const api = {
  async login(email: string, password: string): Promise<User> {
    const res = await http<{ token: string; user: BackendUser }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      },
      true,
    );
    setToken(res.token);
    await fetchAll(res.user);
    return res.user;
  },

  async register(name: string, email: string, password: string): Promise<User> {
    const res = await http<{ token: string; user: BackendUser }>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      },
      true,
    );
    setToken(res.token);
    await fetchAll(res.user);
    return res.user;
  },

  logout() {
    setToken(null);
    commit({ ...emptyDb(), loading: false });
  },

  async refresh(): Promise<void> {
    const user = currentUser(db);
    if (!user) return;
    await fetchAll(user);
  },

  async createOrder(input: {
    customerName: string;
    customerPhone: string;
    orderType: OrderType;
    items: { menuItemId: number | null; itemName: string; quantity: number; unitPrice: number }[];
  }): Promise<Order> {
    const totalAmount = input.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const created = await http<BackendOrderDetail>("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        orderType: input.orderType,
        totalAmount: Number(totalAmount.toFixed(2)),
        items: input.items,
      }),
    });
    const order = toOrder(created);
    upsertOrder(order);
    // Refresh menu counts from backend
    http<BackendMenuItem[]>("/api/menu")
      .then((m) => {
        if (db) commit({ ...db, menu: m.map(toMenu) });
      })
      .catch(() => {});
    return order;
  },

  async advanceStatus(orderId: number, target: OrderStatus, receivedBy?: string): Promise<Order> {
    const updated = await http<BackendOrderDetail>(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: target, receivedBy }),
    });
    const order = toOrder(updated);
    upsertOrder(order);
    return order;
  },

  async updateTotal(orderId: number, amount: number): Promise<Order> {
    const updated = await http<BackendOrderDetail>(`/api/orders/${orderId}/total`, {
      method: "PATCH",
      body: JSON.stringify({ totalAmount: amount }),
    });
    const order = toOrder(updated);
    upsertOrder(order);
    return order;
  },

  async addNote(orderId: number, body: string): Promise<void> {
    const note = await http<{
      id: number;
      authorId: number;
      authorName: string;
      authorRole: Role;
      body: string;
      createdAt: string;
    }>(`/api/orders/${orderId}/notes`, {
      method: "POST",
      body: JSON.stringify({ body: body.trim() }),
    });
    if (!db) return;
    const users = db.users.some((u) => u.id === note.authorId)
      ? db.users
      : [...db.users, { id: note.authorId, name: note.authorName, email: "", role: note.authorRole }];
    const orders = db.orders.map((o) =>
      o.id === orderId
        ? {
            ...o,
            notes: [
              ...o.notes,
              {
                id: note.id,
                authorId: note.authorId,
                authorName: note.authorName,
                body: note.body,
                createdAt: Date.parse(note.createdAt) || Date.now(),
              },
            ],
          }
        : o,
    );
    commit({ ...db, users, orders });
  },

  async addMenuItem(name: string, price: number): Promise<void> {
    const created = await http<BackendMenuItem>("/api/menu", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), price }),
    });
    if (db) {
      commit({ ...db, menu: [...db.menu, toMenu(created)] });
    }
  },

  async resetDemo(): Promise<void> {
    await api.refresh();
  },
};

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong.";
}
