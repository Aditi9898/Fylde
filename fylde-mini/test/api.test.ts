import { beforeEach, describe, expect, it } from "vitest";
import { app, WEBHOOK_SECRET } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("API", () => {
  it("lists products", async () => {
    const res = await app.request("/products");
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: unknown[] };
    expect(json.data.length).toBe(4);
  });

  it("refuses to place an order without a user", async () => {
    const res = await post("/orders", { lines: [{ productId: 1, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("places an order at the standard price for a first-time customer", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { data: { total: string; status: string } };
    expect(json.data.status).toBe("pending");
    expect(json.data.total).toBe("153.99");
  });

  it("rejects an unknown product", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 999, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });
});

const place = (user: string, productId = 3, quantity = 1) =>
  app.request("/orders", {
    method: "POST",
    headers: { "x-user-id": user, "content-type": "application/json" },
    body: JSON.stringify({ lines: [{ productId, quantity }] }),
  });

const pay = (orderId: number) =>
  app.request("/webhooks/payment", {
    method: "POST",
    headers: { "x-webhook-secret": WEBHOOK_SECRET, "content-type": "application/json" },
    body: JSON.stringify({ orderId, paymentId: `pay_${orderId}`, status: "paid" }),
  });

const credit = () => db.users.find((u) => u.id === "u_alice")!.credit;

describe("orders", () => {
  it("rejects zero, negative and fractional quantities", async () => {
    for (const q of [0, -1, 1.5]) {
      expect((await place("u_bob", 3, q)).status).toBe(400);
    }
    expect(db.orders.length).toBe(0);
  });

  it("hides other customers' orders", async () => {
    await place("u_alice");
    const get = (user: string) => app.request("/orders/1", { headers: { "x-user-id": user } });
    expect((await get("u_bob")).status).toBe(404);
    expect((await get("u_alice")).status).toBe(200);
  });
});

describe("payment webhook", () => {
  it("rewards once when the same webhook is repeated", async () => {
    await place("u_bob");
    await pay(1);
    await pay(1);
    expect(credit()).toBe("5.00");
  });

  it("rewards only the referred customer's first paid order", async () => {
    await place("u_bob");
    await place("u_bob");
    await pay(1);
    await pay(2);
    expect(credit()).toBe("5.00");
  });

  it("does not move a dispatched order back to paid", async () => {
    await place("u_bob");
    await pay(1);
    db.orders[0]!.status = "dispatched";
    await pay(1);
    expect(db.orders[0]!.status).toBe("dispatched");
  });
});