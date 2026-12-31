export const boards = {
  stripe: ["Stripe", "stripe.com"],
  cloudflare: ["Cloudflare", "boards.greenhouse.io"],
  gitlab: ["GitLab", "job-boards.greenhouse.io"],
  veeva: ["Veeva", "jobs.lever.co"],
  notion: ["Notion", "jobs.ashbyhq.com"],
  chargepoint: ["ChargePoint", "www.chargepoint.com"],
  twilio: ["Twilio", "job-boards.greenhouse.io"],
  datadog: ["Datadog", "careers.datadoghq.com"],
} as const;
export type Board = keyof typeof boards;

function plain(html: string) {
  return html
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:nbsp|#160);/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 12000);
}

export function listings(board: Board, data: any) {
  const lever = board === "veeva",
    ashby = board === "notion";
  const rows = lever ? data : data?.jobs;
  if (!Array.isArray(rows)) throw Error("Invalid board");
  const [company, host] = boards[board];
  return rows
    .flatMap((row: any) => {
      try {
        const link = new URL(lever ? row.applyUrl || row.hostedUrl : ashby ? row.jobUrl : row.absolute_url);
        if (link.protocol !== "https:" || link.host !== host || link.username || link.password) return [];
        if (
          ["gitlab", "twilio", "cloudflare"].includes(board) &&
          !link.pathname.startsWith("/" + board + "/jobs/")
        )
          return [];
        if (board === "stripe" && !link.pathname.startsWith("/jobs/")) return [];
        if (lever || ashby) {
          if (!/^[a-z0-9-]+$/i.test(row.id || "") || !link.pathname.startsWith("/" + board + "/" + row.id))
            return [];
        } else if (!Number.isSafeInteger(row.id)) return [];
        const title = (lever ? row.text : row.title)?.trim();
        const expiresAt = Date.parse(row.application_deadline);
        if (!title || row.isListed === false || expiresAt <= Date.now()) return [];
        const raw =
          (lever ? row.categories?.location : ashby ? row.location : row.location?.name)?.trim() ||
          "Not specified";
        const location =
          /^IN-|\b(chennai|bangalore|bengaluru|mumbai|delhi|pune|hyderabad|noida|gurugram|gurgaon|kolkata|ahmedabad|coimbatore)\b/i.test(
            raw,
          ) && !/\bindia\b/i.test(raw)
            ? raw + ", India"
            : raw;
        const postedAt = lever ? row.createdAt : Date.parse(ashby ? row.publishedAt : row.first_published);
        const content = lever
          ? [row.descriptionPlain, ...(row.lists || []).map((x: any) => x.content)].join(" ")
          : ashby
            ? row.descriptionPlain
            : row.content;
        const range = row.salaryRange || row.pay_input_ranges?.[0];
        const min = range?.min ?? range?.min_cents / 100;
        const max = range?.max ?? range?.max_cents / 100;
        const salary =
          row.compensation?.compensationTierSummary ||
          (Number.isFinite(min) && Number.isFinite(max) && range.currency
            ? [range.currency, min, "–", max, range.interval || range.interval_type]
                .filter((x) => x != null)
                .join(" ")
            : undefined);
        const mode = String(row.workplaceType || location);
        return [
          {
            id: board + "-" + row.id,
            company,
            title,
            location,
            description: plain(content || ""),
            applyUrl: link.href,
            ...(salary ? { salary: String(salary) } : {}),
            ...(Number.isFinite(expiresAt) ? { expiresAt } : {}),
            ...(Number.isFinite(postedAt) ? { postedAt } : {}),
            workMode: /hybrid/i.test(mode)
              ? "Hybrid"
              : row.isRemote || /remote/i.test(mode)
                ? "Remote"
                : /on[ -]?site/i.test(mode)
                  ? "On-site"
                  : "Not specified",
          },
        ];
      } catch {
        return [];
      }
    })
    .sort((a: any, b: any) => (b.postedAt || 0) - (a.postedAt || 0));
}

const cache = new Map<Board, { until: number; request: Promise<ReturnType<typeof listings>> }>();
export function readBoard(board: Board) {
  const entry = cache.get(board);
  if (entry && entry.until > Date.now()) return entry.request;
  const request = fetch(
    board === "veeva"
      ? "https://api.lever.co/v0/postings/veeva?mode=json"
      : board === "notion"
        ? "https://api.ashbyhq.com/posting-api/job-board/notion?includeCompensation=true"
        : "https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs?content=true",
    { signal: AbortSignal.timeout(12500), redirect: "error", credentials: "omit", referrerPolicy: "no-referrer" },
  )
    .then(async (response) => {
      if (!response.ok) throw new Error("Board unavailable");
      return listings(board, await response.json());
    })
    .catch((error) => {
      cache.delete(board);
      throw error;
    });
  cache.set(board, { until: Date.now() + 600000, request });
  return request;
}
