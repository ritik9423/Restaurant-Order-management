import { describe, expect, it } from "vitest";

import { ApiError, assertCanEditTotal, assertTransition, computeLate } from "@/lib/order-rules";

function statusOf(fn: () => void): number | null {
  try {
    fn();
    return null;
  } catch (e) {
    return e instanceof ApiError ? e.status : -1;
  }
}

const MIN = 60000;

describe("order rules", () => {
  it("moves strictly one step forward (409 otherwise)", () => {
    expect(statusOf(() => assertTransition("PLACED", "PREPARING", "MANAGER"))).toBeNull();
    expect(statusOf(() => assertTransition("PLACED", "READY", "MANAGER"))).toBe(409);
    expect(statusOf(() => assertTransition("READY", "PREPARING", "MANAGER"))).toBe(409);
  });

  it("requires a recipient name on handover (400)", () => {
    expect(statusOf(() => assertTransition("READY", "HANDED_OVER", "COUNTER_STAFF", "  "))).toBe(400);
    expect(statusOf(() => assertTransition("READY", "HANDED_OVER", "COUNTER_STAFF", "Asha"))).toBeNull();
  });

  it("lets only a manager start preparing or edit the total (403)", () => {
    expect(statusOf(() => assertTransition("PLACED", "PREPARING", "COUNTER_STAFF"))).toBe(403);
    expect(statusOf(() => assertTransition("PREPARING", "READY", "COUNTER_STAFF"))).toBeNull();
    expect(statusOf(() => assertCanEditTotal("COUNTER_STAFF", 100))).toBe(403);
    expect(statusOf(() => assertCanEditTotal("MANAGER", 100))).toBeNull();
  });

  it("flags late orders at 20 / 30 / 45 / 90 minutes until they are ready", () => {
    const at = (orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY" | "BULK", mins: number, status = "PLACED" as const) =>
      computeLate({ orderType, status, placedAt: 0 }, mins * MIN).isLate;
    expect(at("DINE_IN", 20)).toBe(false);
    expect(at("DINE_IN", 21)).toBe(true);
    expect(at("TAKEAWAY", 30)).toBe(false);
    expect(at("TAKEAWAY", 31)).toBe(true);
    expect(at("DELIVERY", 45)).toBe(false);
    expect(at("DELIVERY", 46)).toBe(true);
    expect(at("BULK", 90)).toBe(false);
    expect(at("BULK", 91)).toBe(true);
    expect(computeLate({ orderType: "DINE_IN", status: "READY", placedAt: 0 }, 90 * MIN).isLate).toBe(false);
    expect(computeLate({ orderType: "DINE_IN", status: "PREPARING", placedAt: 0 }, 90 * MIN).isLate).toBe(true);
  });
});
