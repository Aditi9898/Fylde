import { describe, expect, it } from "vitest";
import { db, resetDb } from "../src/db";
import { computeTotals, isPriceLockActive, lastSinglePenDispatch } from "../src/lib/pricing";
import type { Order } from "../src/types";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-01-20T10:00:00Z");

describe("isPriceLockActive", () => {
  it("is off when there was no previous single pen", () => {
    expect(isPriceLockActive(null, now)).toBe(false);
  });
  it("is on 24 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 24 * DAY), now)).toBe(true);
  });
  it("is off 25 days and 1 hour after dispatch", () => {
    const dispatched = new Date(now.getTime() - 25 * DAY - 60 * 60 * 1000);
    expect(isPriceLockActive(dispatched, now)).toBe(false);
  });
});

describe("computeTotals", () => {
  resetDb();

  it("adds delivery to a zero-VAT order", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "109.00" }],
      db.products,
      "4.99",
    );
    expect(t).toEqual({
      subtotal: "109.00",
      vat: "0.00",
      delivery: "4.99",
      total: "113.99",
    });
  });

  it("works out the VAT included in a 20% item", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 1, unitPrice: "12.00" }],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("2.00");
    expect(t.total).toBe("16.99");
  });
});

describe("price lock edge cases", () => {
  it("uses the most recent single-pen dispatch, in any order", () => {
    const order = (iso: string) =>
      ({ dispatchedAt: new Date(iso), lines: [{ productId: 1 }] }) as Order;
    const newest = order("2026-03-01T10:00:00Z");
    const orders = [order("2026-01-01T10:00:00Z"), newest, order("2026-02-01T10:00:00Z")];
    expect(lastSinglePenDispatch(orders, db.products)).toEqual(newest.dispatchedAt);
  });

  it("ends the price lock at exactly 25 x 24 hours", () => {
    const sent = new Date("2026-01-01T10:00:00Z");
    const after = (ms: number) => new Date(sent.getTime() + ms);
    expect(isPriceLockActive(sent, after(25 * DAY - 1))).toBe(true);
    expect(isPriceLockActive(sent, after(25 * DAY))).toBe(false);
    expect(isPriceLockActive(sent, after(25 * DAY + 60_000))).toBe(false);
  });
});
