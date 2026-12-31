import { expect, it, vi } from "vitest";
import { analyzeResume, analyzeJobMatch } from "../src/lib/analysis";
import { reviewSkills } from "../src/lib/skills";
import { draft, preview } from "../src/lib/ai";
import { purgeExpired, DAY } from "../src/lib/retention";
import { listings } from "../functions/src/boards";
import { earlyCareer } from "../src/services/jobs/jobFiltering";
import type { JobPosting } from "../src/services/jobs/types";
vi.mock("../src/lib/firebase", () => ({ firebaseApp: {} }));
const job = { company: "Example", jobTitle: "Analyst", jobDescription: "Python and SQL" };
it("gives no credit for being unfamiliar with SQL", () => {
  const result = analyzeJobMatch(analyzeResume("I am unfamiliar with SQL.", "test"), job);
  expect(result.missingSkills).toContain("SQL");
  expect(result.skillScore).toBe(0);
});
it("limits currently learning to the SQL clause", () => {
  const text = "I used Python and am currently learning SQL.";
  const review = reviewSkills(text, job.jobDescription);
  expect(review.find((r) => r.skill === "Python")?.state).toBe("confirmed");
  expect(review.find((r) => r.skill === "SQL")?.state).toBe("learning");
});
it.each([
  ["No experience with Python or SQL", []],
  ["Experienced in Python and SQL", ["Python", "SQL"]],
  ["Currently learning Python", []],
  ["I know Python but have never used SQL", ["Python"]],
])("%s", (text, skills) => {
  const resume = analyzeResume(text, "test");
  const result = analyzeJobMatch(resume, job);
  expect(result.matchedSkills.sort()).toEqual(skills);
  expect(resume.skills.sort()).toEqual(skills);
});
it("separates learning, uncertain, missing and waived skills", () => {
  const r = reviewSkills(
    "Learning Python. Interested in Java.",
    "Python. Java. SQL is not required. Docker preferred.",
  );
  expect(r.map((x) => x.state).sort()).toEqual(["learning", "missing", "uncertain"]);
  expect(r.find((x) => x.skill === "Docker")?.preferred).toBe(true);
});
it("weights requirements and allows scoped corrections", () => {
  const resume = analyzeResume("Python", "test");
  const role = { ...job, jobDescription: "Python required. SQL preferred." };
  expect(analyzeJobMatch(resume, role).skillScore).toBe(67);
  expect(analyzeJobMatch(resume, role, { SQL: "confirmed" }).skillScore).toBe(100);
});
it("rejects old versions, redacts the prompt and ignores fabricated model output", () => {
  const resume = analyzeResume(
    "I know Python but have never used SQL. Private Person 9876543210 private@example.test",
    "test",
  );
  const analysis = { ...analyzeJobMatch(resume, job), id: "analysis" };
  const ctx = { analysis, resume, profile: null, name: "Private Person" };
  expect(preview("coverLetter", ctx)).not.toMatch(/Private|987654|example|SQL/i);
  expect(draft("coverLetter", ctx, ["SQL", "Certified for 20 years"])).not.toMatch(/SQL|Certified|20/);
  expect(() => draft("summary", { ...ctx, resume: analyzeResume("Java", "new") })).toThrow();
  expect(() => draft("summary", { ...ctx, analysis: { ...analysis, versionId: undefined } })).toThrow();
});
it("expires history and saved jobs after grace period", () => {
  const data = {
    versions: { v: { uploadedAt: DAY } },
    savedJobs: { j: { savedAt: DAY } },
    retention: { since: DAY, days: 30 },
  };
  expect(purgeExpired(data, 32 * DAY)).toEqual({ ...data, versions: {}, savedJobs: {} });
});
it("normalizes synthetic Lever and Ashby rows without guessing pay", () => {
  const row = {
    id: "a",
    text: "Fresher",
    categories: { location: "Chennai" },
    applyUrl: "https://jobs.lever.co/veeva/a/apply",
    salaryRange: { min: 1, max: 2, currency: "INR" },
  };
  const [job] = listings("veeva", [row, { ...row, applyUrl: "https://example.test/a" }]);
  expect(job.location).toContain("India");
  expect(job.salary).toContain("INR");
  const [ash] = listings("notion", {
    jobs: [{ id: "a", jobUrl: "https://jobs.ashbyhq.com/notion/a", title: "Analyst", location: "Pune" }],
  });
  expect(ash.salary).toBeUndefined();
  expect(earlyCareer(job as JobPosting, "fresher")).toBe(true);
  expect(earlyCareer({ ...job, description: "1–2 years", title: "Engineer" } as JobPosting, "junior")).toBe(true);
  expect(earlyCareer({ ...job, description: "5 years required", title: "Engineer" } as JobPosting, "junior")).toBe(
    false,
  );
});
it("ignores email handles and splits required and preferred clauses", () => {
  const review = reviewSkills("python@example.test. Learning SQL", "Python required and SQL preferred");
  expect(review.find((r) => r.skill === "Python")?.state).toBe("missing");
  expect(review.find((r) => r.skill === "SQL")).toMatchObject({ preferred: true, state: "learning" });
});
it("does not credit a waived requirement or generate fallback qualifications", () => {
  const resume = analyzeResume("No experience with SQL or Python.", "test");
  const analysis = {
    ...analyzeJobMatch(resume, { ...job, jobDescription: "SQL is not required. Python required." }),
    id: "1",
  };
  expect(analysis.review?.map((r) => r.skill)).toEqual(["Python"]);
  const ctx = { resume, analysis, profile: null, name: "Example" };
  expect(draft("coverLetter", ctx)).not.toMatch(/SQL|Python|technical background/);
});
it("omits expired listings, filters by city and posting age", async () => {
  const { filterJobs } = await import("../src/services/jobs/jobFiltering");
  const { deduplicateJobs } = await import("../src/services/jobs/jobSearch");
  const job = {
    id: "test",
    location: "Chennai, India",
    title: "Analyst",
    company: "Example",
    skills: [],
    description: "",
    postedAt: Date.now(),
    applyUrl: "https://example.test/role",
    source: "Demo",
  } as unknown as JobPosting;
  const rows = [{ job, overallScore: 10 }] as import("../src/services/jobs/types").JobRecommendation[];
  expect(filterJobs(rows, { days: 7, location: "Chennai" })).toHaveLength(1);
  expect(filterJobs(rows, { days: 7, location: "Mumbai" })).toHaveLength(0);
  expect(deduplicateJobs([{ ...job, expiresAt: 1 }])).toHaveLength(0);
});
