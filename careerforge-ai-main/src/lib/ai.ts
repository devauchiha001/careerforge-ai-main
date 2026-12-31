import { extractSkills, evidence } from "./skills";
import type { CareerProfile, GeneratedDoc, GeneratedKind, JobAnalysis, ResumeData } from "./database";
import { GEMINI_MODEL } from "./env";
import { firebaseApp } from "./firebase";
import { listJoin } from "./analysis";

export const GENERATED_KINDS: { kind: GeneratedKind; label: string; description: string }[] = [
  {
    kind: "coverLetter",
    label: "Cover letter",
    description: "A short introduction grounded in confirmed skills.",
  },
  {
    kind: "recruiterMessage",
    label: "Recruiter message",
    description: "A short LinkedIn or email outreach note.",
  },
  { kind: "summary", label: "Resume summary", description: "A target role and a summary of confirmed skills." },
  { kind: "interview", label: "Interview prep", description: "Likely questions with talking points." },
  {
    kind: "applicationIntro",
    label: "Application intro",
    description: "A concise, role-specific introduction for an application form.",
  },
  {
    kind: "whyHire",
    label: "Why hire me",
    description: "A specific answer grounded in your resume and this role.",
  },
];

type Context = { analysis: JobAnalysis; resume: ResumeData; profile: CareerProfile | null; name: string };

function approved({ resume, analysis }: Context) {
  if (!resume.versionId || resume.versionId !== analysis.versionId)
    throw Error("Recalculate this match before drafting.");
  const dictionary = extractSkills(analysis.jobDescription);
  return (analysis.review || [])
    .filter(
      (r) =>
        r.state === "confirmed" &&
        dictionary.includes(r.skill) &&
        (r.corrected || evidence(resume.text, r.skill)?.state === "confirmed"),
    )
    .map((r) => r.skill);
}

// Allowlist canonical dictionary terms. Free text and contact fields never enter this prompt.
export function preview(kind: GeneratedKind, context: Context) {
  return JSON.stringify(
    {
      task: "Order these skills for the draft. Return only a JSON array of the same strings.",
      kind,
      skills: approved(context),
    },
    null,
    2,
  );
}

export function draft(kind: GeneratedKind, context: Context, order: string[] = []) {
  const { analysis: a, name } = context;
  const skills = approved(context);
  const ranked = [...new Set([...order.filter((s) => skills.includes(s)), ...skills])];
  const role = a.jobTitle + (a.company ? " at " + a.company : "");
  const focus = ranked.length ? "My relevant skills include " + listJoin(ranked.slice(0, 4)) + "." : "";
  const connection = ranked.length
    ? "I’d welcome the opportunity to discuss how I would approach the " +
      ranked[0] +
      " work described in your posting."
    : "";
  const ask = "Which priorities would you like the person in this role to tackle first?";
  const intro = ["I’m interested in the " + role + " position.", focus].filter(Boolean).join(" ");
  switch (kind) {
    case "coverLetter":
      return [
        "Dear Hiring Manager,",
        intro,
        connection,
        ask,
        "Thank you for considering my application.",
        "Sincerely,\n" + name,
      ]
        .filter(Boolean)
        .join("\n\n");
    case "summary":
      return ["Target role · " + role, focus || "Add a verified example before sharing."].join("\n");
    case "interview":
      return [
        "Interview preparation · " + role,
        ...(a.review || [])
          .slice(0, 8)
          .map((r) =>
            r.state === "confirmed"
              ? "How have you used " + r.skill + "? Describe a real task, your decisions and the outcome."
              : "The posting mentions " + r.skill + ". What would you need to learn or clarify?",
          ),
        "Review this job excerpt and prepare one relevant example:\n" + a.jobDescription.slice(0, 450),
        ask,
      ].join("\n\n");
    case "applicationIntro":
      return intro;
    case "recruiterMessage":
      return "Hello,\n\n" + intro + " " + ask + "\n\n" + name;
    case "whyHire":
      return [focus, "I’d like to discuss how I would approach the priorities of the " + role + " position."]
        .filter(Boolean)
        .join(" ");
  }
}

export async function generateDocument(
  kind: GeneratedKind,
  context: Context,
  useAI = false,
): Promise<GeneratedDoc & { notice?: string }> {
  const base = { versionId: context.resume.versionId, createdAt: Date.now(), text: draft(kind, context) };
  if (!useAI) return { ...base, source: "template" };
  try {
    const { getAI, getGenerativeModel, GoogleAIBackend } = await import("firebase/ai");
    const model = getGenerativeModel(getAI(firebaseApp, { backend: new GoogleAIBackend() }), {
      model: GEMINI_MODEL,
    });
    const result = await model.generateContent(preview(kind, context));
    const order = JSON.parse(result.response.text());
    if (!Array.isArray(order) || order.some((s) => !approved(context).includes(s))) throw Error();
    return { ...base, text: draft(kind, context, order), source: "ai" };
  } catch {
    return { ...base, source: "template", notice: "Gemini ranking unavailable. A local draft was saved." };
  }
}
