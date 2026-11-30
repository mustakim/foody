// Pure balance math over ledger entries, kept free of the Blocks client so it
// can be unit-tested and reused by the reconciliation check.
import { roundMoney } from "../../lib/blocks/items";

export type EntryType = "credit" | "claim" | "charge" | "adjustment";

export type LedgerEntry = Record<string, unknown> & {
  ItemId?: string;
  UserId?: string;
  UserName?: string;
  // credit = cash paid in, claim = amount claimed from the office for the
  // person, charge = snacks cost, adjustment = admin correction (Amount is
  // signed: positive adds to the balance, negative deducts).
  EntryType?: EntryType;
  Amount?: number;
  EntryDate?: string;
  Note?: string;
  DailyExpenseId?: string;
  EnteredByName?: string;
  CreatedDate?: string;
};

// A day's meal charges: linked by expense id, plus any for that date whose
// link was never filled in.
export function chargesForExpense(entries: LedgerEntry[], expenseId: string, expenseDate: string): LedgerEntry[] {
  return entries.filter((entry) => entry.EntryType === "charge" && (entry.DailyExpenseId ? entry.DailyExpenseId === expenseId : entry.EntryDate === expenseDate));
}

// Cash and claims add to the balance, snacks charges subtract from it,
// adjustments carry their own sign.
export function signedAmount(entry: LedgerEntry): number {
  const amount = Number(entry.Amount ?? 0);
  return entry.EntryType === "charge" ? -amount : amount;
}

export function balanceOf(entries: LedgerEntry[]): number {
  return roundMoney(entries.reduce((sum, entry) => sum + signedAmount(entry), 0));
}

// credited = cash paid in, claimed = office claims; adjustments count as
// cash, so cash + claim - snacks cost = balance.
export type UserBalance = { userId: string; userName: string; credited: number; claimed: number; charged: number; adjusted: number; balance: number };

export const cashOf = (row: { credited: number; adjusted: number }) => roundMoney(row.credited + row.adjusted);

export function balancesByUser(entries: LedgerEntry[]): Map<string, UserBalance> {
  const balances = new Map<string, UserBalance>();
  for (const entry of entries) {
    if (!entry.UserId) continue;
    const current = balances.get(entry.UserId) ?? { adjusted: 0, balance: 0, charged: 0, claimed: 0, credited: 0, userId: entry.UserId, userName: entry.UserName ?? "" };
    const amount = Number(entry.Amount ?? 0);
    if (entry.EntryType === "charge") current.charged = roundMoney(current.charged + amount);
    else if (entry.EntryType === "adjustment") current.adjusted = roundMoney(current.adjusted + amount);
    else if (entry.EntryType === "claim") current.claimed = roundMoney(current.claimed + amount);
    else current.credited = roundMoney(current.credited + amount);
    current.balance = roundMoney(current.credited + current.claimed + current.adjusted - current.charged);
    balances.set(entry.UserId, current);
  }
  return balances;
}
