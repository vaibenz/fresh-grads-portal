import "server-only";
import type { Transaction } from "@libsql/client";
import { one, run } from "./db";
import { TOKENS } from "./config";
import { sgDate } from "./rules";

export class InsufficientTokensError extends Error {
  constructor(public needed: number, public balance: number) {
    super(`This needs ${needed} tokens but you have ${balance}.`);
  }
}

type Tx = Transaction;

export async function balance(userId: string, tx?: Tx): Promise<number> {
  const r = await one<{ b: number | null }>("SELECT SUM(delta) AS b FROM token_ledger WHERE user_id = ?", [userId], tx);
  return Number(r?.b ?? 0);
}

/** Idempotent: the unique idem_key means at most one grant per user per Singapore day. */
export async function ensureDailyGrant(userId: string): Promise<void> {
  const day = sgDate();
  await run(
    "INSERT OR IGNORE INTO token_ledger (user_id, delta, reason, idem_key) VALUES (?, ?, 'Daily allowance', ?)",
    [userId, TOKENS.DAILY_GRANT, `daily:${userId}:${day}`],
  );
}

/** Must be called inside withTx so the balance check and the debit are atomic. */
export async function spend(tx: Tx, userId: string, amount: number, reason: string, ref?: string): Promise<void> {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("Invalid token amount");
  const b = await balance(userId, tx);
  if (b < amount) throw new InsufficientTokensError(amount, b);
  await run("INSERT INTO token_ledger (user_id, delta, reason, ref) VALUES (?, ?, ?, ?)", [userId, -amount, reason, ref ?? null], tx);
}

export async function refund(tx: Tx, userId: string, amount: number, reason: string, ref: string): Promise<void> {
  await run(
    "INSERT OR IGNORE INTO token_ledger (user_id, delta, reason, ref, idem_key) VALUES (?, ?, ?, ?, ?)",
    [userId, amount, reason, ref, `refund:${ref}`],
    tx,
  );
}
