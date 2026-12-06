"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { cancelPlus, demoBilling, grantPlus, paymentLink } from "@/lib/plans";
import { q } from "@/components/ui";

export async function upgradePlus() {
  const user = await requireUser();
  const link = paymentLink("plus");
  if (link) redirect(link);
  if (!demoBilling("plus")) redirect(q("/plus", { error: "Plus is not available yet. Please check back soon." }));
  await grantPlus(user.id, "demo");
  redirect(q("/plus", { ok: "Plus is active for 30 days. Demo site: no payment was taken." }));
}

export async function cancelPlusAction() {
  const user = await requireUser();
  await cancelPlus(user.id, "self");
  redirect(q("/plus", { ok: "Plus cancelled. You are back on the free plan." }));
}
