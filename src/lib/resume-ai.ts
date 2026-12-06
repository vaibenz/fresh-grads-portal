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

/**
 * Any OpenAI-compatible chat API works. Google Gemini has a free tier and an
 * OpenAI-compatible endpoint, so GEMINI_API_KEY is checked first.
 */
function provider(): { url: string; key: string; model: string; extra: Record<string, unknown> } | null {
  if (process.env.GEMINI_API_KEY) {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL ?? "gemini-3.8-flash",
      // Gemini "thinks" by default, which made resumes time out. Low effort is plenty for rewriting notes.
      extra: { reasoning_effort: "low" },
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return { url: "https://api.openai.com/v1/chat/completions", key: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL ?? "gpt-4o-mini", extra: { max_tokens: 1800, temperature: 0.3 } };
  }
  return null;
}

/** Some models wrap JSON in markdown fences; strip them before parsing. */
function parseJson(text: string): unknown {
  return JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
}

/** Calls the configured AI provider; otherwise falls back to a deterministic template. */
export async function buildResume(input: ResumeInput): Promise<{ output: ResumeOutput; source: "ai" | "template" }> {
  const ai = provider();
  if (ai) {
    try {
      const res = await fetch(ai.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${ai.key}`, "Content-Type": "application/json" },
        // The page allows 60s (maxDuration); leave a few seconds to save the result.
        signal: AbortSignal.timeout(52_000),
        body: JSON.stringify({
          model: ai.model,
          ...ai.extra,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: JSON.stringify({ ...input, email: undefined, phone: undefined }) },
          ],
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { choices: { message: { content: string } }[] };
        const parsed = ResumeOutput.safeParse(parseJson(data.choices[0].message.content));
        if (parsed.success) return { output: parsed.data, source: "ai" };
      }
      console.error("AI resume generation failed, using template", res.status);
    } catch (e) {
      console.error("AI resume generation error, using template", e);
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
