/**
 * What a client has paid and still owes on an invoice. All integer kobo.
 *
 * Money arrives two ways: a deposit typed onto the invoice (deposit_kobo) and
 * payment records (cash, transfer, Paystack) in the payments table. Only
 * confirmed payments count. Fetch invoices with `payments(amount_kobo, status)`
 * embedded so part-payments are included.
 *
 * Kept identical in medja-app and medja-native (a test enforces it).
 */

export interface PaymentLike {
  amount_kobo: number;
  status?: string | null;
}

export interface InvoiceMoney {
  total_kobo: number;
  deposit_kobo: number | null;
  status?: string | null;
  payments?: PaymentLike[] | null;
}

/** Deposit plus confirmed payments. */
export function paidKobo(inv: InvoiceMoney): number {
  const payments = (inv.payments ?? [])
    .filter((p) => p.status === "confirmed")
    .reduce((s, p) => s + p.amount_kobo, 0);
  return (inv.deposit_kobo ?? 0) + payments;
}

/** What is still owed; never negative. */
export function balanceKobo(inv: InvoiceMoney): number {
  return Math.max(0, inv.total_kobo - paidKobo(inv));
}

/** Total still owed across invoices that are not marked paid. */
export function outstandingKobo(invoices: InvoiceMoney[]): number {
  return invoices
    .filter((i) => i.status !== "paid")
    .reduce((s, i) => s + balanceKobo(i), 0);
}
