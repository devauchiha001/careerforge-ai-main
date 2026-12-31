import type { JobRecommendation, JobPosting } from "./types";

export type JobFilters = {
  days?: number;
  query?: string;
  location?: string;
  employment?: string;
  experienceLevel?: string;
  skill?: string;
  workMode?: JobPosting["workMode"] | "all";
  source?: string;
  minimumMatch?: number;
  salaryOnly?: boolean;
  excludeIds?: ReadonlySet<string>;
};

export function earlyCareer(job: JobPosting, level: string) {
  const text = [job.experienceLevel, job.title, job.description].join(" ");
  const years = job.yearsRequired ?? Number(text.match(/\b(\d+)\s*(?:[–-]|to)?\s*\d*\+?\s*years?\b/i)?.[1]);
  const fresh = /\b(freshers?|new grad(?:uate)?s?|entry[- ]level|no experience required|campus hire)\b/i.test(
    text,
  );
  if (/\b(senior|principal|director|staff|lead)\b/i.test(job.title)) return false;
  return Number.isFinite(years) ? years <= (level === "fresher" ? 0 : 2) : fresh;
}

export function filterJobs(jobs: JobRecommendation[], filters: JobFilters): JobRecommendation[] {
  const query = filters.query?.trim().toLowerCase() ?? "";
  const places =
    filters.location
      ?.split(/[,\n]/)
      .map((place) => place.trim().toLowerCase())
      .filter(Boolean) ?? [];
  const skill = filters.skill?.trim().toLowerCase() ?? "";

  return jobs.filter(({ job, overallScore }) => {
    const searchable =
      `${job.title} ${job.company} ${job.location} ${(job.locationRestrictions ?? []).join(" ")} ${job.description} ${job.skills.join(" ")}`.toLowerCase();
    return (
      (!job.expiresAt || job.expiresAt > Date.now()) &&
      (!filters.days || (!!job.postedAt && job.postedAt >= Date.now() - filters.days * 86400000)) &&
      !filters.excludeIds?.has(job.id) &&
      (!query || searchable.includes(query)) &&
      (!places.length ||
        places.some((place) =>
          job.location
            .toLowerCase()
            .replace("bangalore", "bengaluru")
            .includes(place.replace("bangalore", "bengaluru")),
        )) &&
      (!filters.employment ||
        filters.employment === "all" ||
        job.employmentType?.toLowerCase().includes(filters.employment.toLowerCase())) &&
      (!filters.experienceLevel ||
        filters.experienceLevel === "all" ||
        (["fresher", "junior"].includes(filters.experienceLevel)
          ? earlyCareer(job, filters.experienceLevel)
          : job.experienceLevel?.toLowerCase().includes(filters.experienceLevel.toLowerCase()))) &&
      (!skill || job.skills.some((item) => item.toLowerCase().includes(skill))) &&
      (!filters.workMode || filters.workMode === "all" || job.workMode === filters.workMode) &&
      (!filters.source ||
        filters.source === "all" ||
        (filters.source === "direct"
          ? (job.sources ?? [job.source]).some((name) => name.endsWith(" Careers"))
          : (job.sources ?? [job.source]).includes(filters.source))) &&
      overallScore >= (filters.minimumMatch ?? 0) &&
      (!filters.salaryOnly || !!job.salary)
    );
  });
}
