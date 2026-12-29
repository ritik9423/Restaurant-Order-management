// Workflow and permission rules. In production these are enforced by the API;
// this module mirrors them so the frontend-only build behaves the same way.

export type Role = "MANAGER" | "COUNTER_STAFF";
export type OrderType = "DINE_IN" | "TAKEAWAY" | "DELIVERY" | "BULK";
export type OrderStatus = "PLACED" | "PREPARING" | "READY" | "HANDED_OVER";

export const STATUS_FLOW: readonly OrderStatus[] = ["PLACED", "PREPARING", "READY", "HANDED_OVER"];
export const ORDER_TYPES: readonly OrderType[] = ["DINE_IN", "TAKEAWAY", "DELIVERY", "BULK"];

export const LATE_LIMIT_MINUTES: Record<OrderType, number> = {
  DINE_IN: 20,
  TAKEAWAY: 30,
  DELIVERY: 45,
  BULK: 90,
};

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function nextStatus(status: OrderStatus): OrderStatus | null {
  const i = STATUS_FLOW.indexOf(status);
  return STATUS_FLOW[i + 1] ?? null;
}

/** Throws ApiError when the move is not allowed: 409 order, 403 role, 400 recipient. */
export function assertTransition(
  current: OrderStatus,
  target: OrderStatus,
  role: Role,
  receivedBy?: string,
): void {
  if (nextStatus(current) !== target) {
    throw new ApiError(409, "Orders move one step at a time and never backward.");
  }
  if (target === "PREPARING" && role !== "MANAGER") {
    throw new ApiError(403, "Only a manager can approve preparation.");
  }
  if (target === "HANDED_OVER" && !receivedBy?.trim()) {
    throw new ApiError(400, "Enter the name of the person who received the order.");
  }
}

export function assertCanEditTotal(role: Role, amount: number): void {
  if (role !== "MANAGER") {
    throw new ApiError(403, "Only a manager can change the order total.");
  }
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ApiError(400, "Enter a valid amount.");
  }
}

export interface LateInfo {
  isLate: boolean;
  minutesElapsed: number;
  limitMinutes: number;
}

/** Late = not yet READY or HANDED_OVER once the limit for its type has passed. Never stored. */
export function computeLate(
  order: { orderType: OrderType; status: OrderStatus; placedAt: number },
  now: number,
): LateInfo {
  const limitMinutes = LATE_LIMIT_MINUTES[order.orderType];
  const minutesElapsed = Math.max(0, Math.floor((now - order.placedAt) / 60000));
  const waiting = order.status === "PLACED" || order.status === "PREPARING";
  return { isLate: waiting && minutesElapsed > limitMinutes, minutesElapsed, limitMinutes };
}
