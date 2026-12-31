import { boards, readBoard, type Board } from "../../../../functions/src/boards";
import { extractSkills } from "../../../lib/skills";
import type { JobProvider } from "../jobProvider";
import type { JobPosting } from "../types";

export function employers(country = ""): JobProvider[] {
  const preferred = country.trim().toLowerCase();
  return (Object.keys(boards) as Board[]).map(board => {
    const name = boards[board][0] + " Careers";
    return {
      id: board + "-" + encodeURIComponent(preferred), name,
      async fetchPage(cursor) {
        const offset = Number(cursor || 0);
        const rows = [...await readBoard(board)];
        if (preferred) rows.sort((a,b) => Number(b.location.toLowerCase().includes(preferred)) -
          Number(a.location.toLowerCase().includes(preferred)));
        const jobs: JobPosting[] = rows.slice(offset, offset + 15).map(job => ({
          ...job, workMode: job.workMode as JobPosting["workMode"], source: name, sourceUrl: job.applyUrl, eligibility: "unknown",
          skills: extractSkills(job.title + " " + job.description),
        }));
        const next = offset + jobs.length;
        return { jobs, hasMore: rows.length > next, nextCursor: rows.length > next ? String(next) : undefined };
      },
    };
  });
}
