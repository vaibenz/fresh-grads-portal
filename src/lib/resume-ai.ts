import "server-only";
import { z } from "zod";

export const ResumeInput = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().max(30).optional().default(""),
  targetRole: z.string().trim().min(2).max(80),
  education: z.string().trim().min(5).max(2000),
  experience: z.string().trim().max(4000).optional().default(""),
  projects: z.string().trim().max(4000).optional().default(""),
  skills: z.string().trim().min(2).max(1000),
});
export type ResumeInput = z.infer<typeof ResumeInput>;

const Section = z.object({ heading: z.string(), subheading: z.string().optional().default(""), bullets: z.array(z.string()) });
export const ResumeOutput = z.object({
  summary: z.string(),
  education: z.array(Section),
  experience: z.array(Section),
  projects: z.array(Section),
  skills: z.array(z.object({ category: z.string(), items: z.string() })),
});
export type ResumeOutput = z.infer<typeof ResumeOutput>;

const SYSTEM = `You turn a Singapore fresh graduate's rough notes into a one-page, ATS-friendly resume.
Rules:
- Use ONLY facts present in the notes. Never invent employers, dates, numbers, tools, awards or outcomes.
- If a metric is not given, write the bullet without one.
- Bullets start with a strong past-tense verb, at most 25 words, no first person.
- Tailor ordering and wording to the target role.
- Use British spelling (Singapore convention).
Return JSON matching: {"summary": string (2 sentences), "education":[{"heading","subheading","bullets":[]}], "experience":[...same], "projects":[...same], "skills":[{"category","items"}]}.`;

/** Calls OpenAI when OPENAI_API_KEY is set; otherwise falls back to a deterministic template. */
export async function buildResume(input: ResumeInput): Promise<{ output: ResumeOutput; source: "ai" | "template" }> {
  const key = process.env.OPENAI_API_KEY;
  if (key) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
          temperature: 0.3,
          max_tokens: 1800,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: JSON.stringify({ ...input, email: undefined, phone: undefined }) },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices: { message: { content: string } }[] };
        const parsed = ResumeOutput.safeParse(JSON.parse(data.choices[0].message.content));
        if (parsed.success) return { output: parsed.data, source: "ai" };
      }
      console.error("OpenAI resume generation failed, using template", res.status);
    } catch (e) {
      console.error("OpenAI resume generation error, using template", e);
    }
  }
  return { output: templateResume(input), source: "template" };
}

/** Each non-empty block separated by a blank line becomes a section; first line is the heading. */
function blocks(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").map((l) => l.replace(/^[-*•]\s*/, "").trim()).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map(([heading, ...bullets]) => ({ heading, subheading: "", bullets }));
}

export function templateResume(input: ResumeInput): ResumeOutput {
  return {
    summary: `Fresh graduate seeking a ${input.targetRole} role.`,
    education: blocks(input.education),
    experience: blocks(input.experience),
    projects: blocks(input.projects),
    skills: [{ category: "Skills", items: input.skills }],
  };
}
