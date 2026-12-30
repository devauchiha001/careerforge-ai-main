import { httpsCallable } from "firebase/functions";
import { functions } from "../../../lib/firebase";
import { extractSkills } from "../../../lib/skills";
import type { JobProvider } from "../jobProvider";
import type { JobPosting } from "../types";

type Page = { jobs: Pick<JobPosting, "id" | "title" | "description" | "company" | "location" | "applyUrl" | "postedAt" | "workMode">[]; hasMore: boolean };
const fetchBoard = httpsCallable<{ board: string; offset: number; country: string }, Page>(
  functions, "employerJobs", { timeout: 19000 });

export function employers(country = ""): JobProvider[] {
  return ["ChargePoint", "Twilio", "Datadog"].map(company => {
    const board = company.toLowerCase();
    const name = company + " Careers";
    return {
      id: board + "-" + encodeURIComponent(country), name,
      async fetchPage(cursor) {
        const offset = Number(cursor || 0);
        const { data } = await fetchBoard({ board, offset, country });
        return {
          jobs: data.jobs.map(job => ({
            ...job, source: name, sourceUrl: job.applyUrl, eligibility: "unknown" as const,
            skills: extractSkills(job.title + " " + job.description),
          })),
          hasMore: data.hasMore,
          nextCursor: data.hasMore ? String(offset + data.jobs.length) : undefined,
        };
      },
    };
  });
}
