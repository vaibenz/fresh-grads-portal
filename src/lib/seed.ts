import type { Client } from "@libsql/client";
import { sha256 } from "./crypto";

// Demo content only. All people and companies below are fictional.
const MENTORS = [
  ["Tan Boon Huat", "Retired Regional CFO, logistics group", "Finance", 34, "Spent three decades in corporate finance across Singapore, Jakarta and Bangkok. Happy to review budgets, talk through finance careers and help you prepare for case interviews.", 30, "English, Mandarin, Hokkien"],
  ["Dr Kamala Devi", "Former Head of Engineering, public healthcare IT", "Technology", 31, "Led engineering teams that built hospital systems. Coaches on system design interviews, first-job habits and growing into tech lead roles.", 40, "English, Tamil"],
  ["Ahmad Rahim", "Retired Operations Director, shipping and ports", "Operations", 36, "Ran port operations and procurement. Good for supply chain careers, negotiating your first offer and working with senior stakeholders.", 25, "English, Malay"],
  ["Linda Ong", "Former Partner, audit and advisory firm", "Accounting", 29, "Hired and trained hundreds of graduates. Mock interviews, CV reviews and advice on professional exams.", 35, "English, Mandarin"],
  ["Richard Chua", "Serial founder, two exits", "Startups", 27, "Built and sold two B2B software companies. Pressure tests startup ideas, pitch decks and early hiring plans.", 50, "English"],
  ["Mdm Siti Aminah", "Retired Principal, secondary school", "Education", 33, "Thirty years in education and leadership. Helps with public speaking, confidence and career direction.", 20, "English, Malay"],
] as const;

function daysFromNow(d: number, hour: number): string {
  const t = new Date(Date.now() + d * 86400000);
  t.setUTCHours(hour - 8, 0, 0, 0); // hour in SGT
  return t.toISOString();
}

export async function seed(c: Client) {
  const { rows } = await c.execute("SELECT COUNT(*) AS n FROM mentors");
  if (Number(rows[0].n) > 0) return;

  for (const m of MENTORS) {
    await c.execute({
      sql: "INSERT INTO mentors (name, former_role, industry, years_exp, bio, rate_tokens, languages) VALUES (?,?,?,?,?,?,?)",
      args: [...m],
    });
  }

  const talks = [
    ["Breaking into backend engineering", "Priya Nair", "Harbourline Logistics", daysFromNow(5, 19), "Online (Zoom)", 200, 15, "What a backend team actually looks for in a graduate hire, with a live walkthrough of a real (anonymised) interview question."],
    ["Your first 90 days in consulting", "Marcus Lee", "Northbridge Advisory", daysFromNow(9, 18), "Level 3 Seminar Room, Fusionopolis", 60, 25, "How analysts get staffed, how to manage your manager and how performance is really judged."],
    ["Fintech in ASEAN: where the jobs are", "Grace Lim", "Lumen Pay", daysFromNow(14, 19), "Online (Zoom)", 300, 10, "A tour of payments, lending and wealth tech across the region, and the skills that get graduates hired."],
  ] as const;
  for (const t of talks) {
    await c.execute({
      sql: "INSERT INTO talks (title, speaker, company, starts_at, venue, capacity, cost_tokens, description) VALUES (?,?,?,?,?,?,?,?)",
      args: [...t],
    });
  }

  const demoCode = process.env.PARTNER_DEMO_CODE ?? ((process.env.SINGPASS_MODE ?? "mock") === "mock" ? "demo-partner-2026" : null);
  if (demoCode) {
    await c.execute({
      sql: "INSERT OR IGNORE INTO partners (name, access_code_hash) VALUES (?, ?)",
      args: ["Demo Employer Pte Ltd", sha256(demoCode)],
    });
  }
}
