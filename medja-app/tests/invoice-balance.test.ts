import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { paidKobo, balanceKobo, outstandingKobo } from "@/features/invoices/balance";

const inv = (
  total_kobo: number,
  deposit_kobo: number,
  payments: { amount_kobo: number; status: string }[] = [],
  status = "balance_due",
) => ({ total_kobo, deposit_kobo, status, payments });

describe("paidKobo", () => {
  it("adds the deposit and confirmed payments", () => {
    expect(paidKobo(inv(3500000, 500000, [{ amount_kobo: 1000000, status: "confirmed" }]))).toBe(1500000);
  });

  it("ignores pending payments", () => {
    expect(paidKobo(inv(3500000, 0, [{ amount_kobo: 1750000, status: "pending" }]))).toBe(0);
  });

  it("handles invoices fetched without payments", () => {
    expect(paidKobo({ total_kobo: 1000, deposit_kobo: 200 })).toBe(200);
    expect(paidKobo({ total_kobo: 1000, deposit_kobo: 200, payments: null })).toBe(200);
  });
});

describe("balanceKobo", () => {
  it("counts a part-payment against the total", () => {
    // ₦35,000 invoice with a confirmed ₦17,500 transfer: ₦17,500 still owed.
    expect(balanceKobo(inv(3500000, 0, [{ amount_kobo: 1750000, status: "confirmed" }]))).toBe(1750000);
  });

  it("never goes below zero when overpaid", () => {
    expect(balanceKobo(inv(1000000, 600000, [{ amount_kobo: 600000, status: "confirmed" }]))).toBe(0);
  });
});

describe("outstandingKobo", () => {
  it("sums balances of unpaid invoices only", () => {
    const rows = [
      inv(3500000, 0, [{ amount_kobo: 1750000, status: "confirmed" }]), // 1,750,000 left
      inv(1800000, 0), // 1,800,000 left
      inv(5000000, 0, [{ amount_kobo: 5000000, status: "confirmed" }], "paid"), // excluded
    ];
    expect(outstandingKobo(rows)).toBe(3550000);
  });
});

describe("native copy", () => {
  it("is identical to the web helper", () => {
    const web = readFileSync(resolve(__dirname, "../src/features/invoices/balance.ts"), "utf8");
    const native = readFileSync(resolve(__dirname, "../../medja-native/src/features/invoices/balance.ts"), "utf8");
    expect(native).toBe(web);
  });
});
