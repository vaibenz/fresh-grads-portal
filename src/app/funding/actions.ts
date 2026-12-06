"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { q } from "@/components/ui";
import { COLLATERAL, STAGES } from "@/lib/funding";


const Application = z
  .object({
    company_name: z.string().trim().min(2, "Enter your company name").max(120),
    uen: z.string().trim().toUpperCase().regex(/^$|^[0-9]{8,9}[A-Z]$|^[TSR]\d{2}[A-Z]{2}\d{4}[A-Z]$/, "That UEN format does not look right").optional().default(""),
    stage: z.enum(STAGES),
    amount_sgd: z.coerce.number().int().min(5000, "Minimum request is S$5,000").max(100000, "Maximum request is S$100,000"),
    equity_offered_pct: z.coerce.number().min(1, "Offer at least 1%").max(49, "You must keep majority ownership: offer at most 49%"),
    collateral_type: z.enum(COLLATERAL),
    collateral_value_sgd: z.coerce.number().int().min(0).max(10_000_000),
    pitch: z.string().trim().min(100, "Your pitch needs at least 100 characters").max(4000),
    use_of_funds: z.string().trim().min(30, "Tell us how you will use the money (at least 30 characters)").max(2000),
    declaration: z.literal("on", { message: "Please confirm the declaration" }),
  });

export async function apply(form: FormData) {
  const user = await requireUser();
  const p = Application.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/funding", { error: p.error.issues[0].message }));
  const d = p.data;
  await run(
    `INSERT INTO funding_applications (user_id, company_name, uen, stage, amount_sgd, equity_offered_pct, collateral_type, collateral_value_sgd, pitch, use_of_funds)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [user.id, d.company_name, d.uen || null, d.stage, d.amount_sgd, d.equity_offered_pct, d.collateral_type, d.collateral_value_sgd, d.pitch, d.use_of_funds],
  );
  redirect(q("/funding", { ok: "Application submitted. Our investment committee reviews applications every two weeks." }));
}

export async function withdraw(form: FormData) {
  const user = await requireUser();
  await run("UPDATE funding_applications SET status = 'withdrawn' WHERE id = ? AND user_id = ? AND status IN ('submitted','under_review')", [Number(form.get("id")), user.id]);
  redirect(q("/funding", { ok: "Application withdrawn." }));
}
