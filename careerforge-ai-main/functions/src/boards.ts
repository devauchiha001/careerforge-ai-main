export const boards = {
  chargepoint: ["ChargePoint", "www.chargepoint.com"],
  twilio: ["Twilio", "job-boards.greenhouse.io"],
  datadog: ["Datadog", "careers.datadoghq.com"],
} as const;
export type Board = keyof typeof boards;

function plain(html: string) {
  return html.replaceAll("&lt;", "<").replaceAll("&gt;", ">")
    .replace(/<[^>]*>/g, " ").replace(/&(?:nbsp|#160);/g, " ")
    .replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'")
    .replace(/\s+/g, " ").trim().slice(0, 12000);
}

export function listings(board: Board, data: any) {
  if (!Array.isArray(data?.jobs)) throw new Error("Invalid board");
  const [company, host] = boards[board];
  return data.jobs.flatMap((row: any) => {
    try {
      const link = new URL(row.absolute_url);
      if (link.protocol !== "https:" || link.host !== host || link.username || link.password ||
        (board === "twilio" && !link.pathname.startsWith("/twilio/jobs/")) ||
        !Number.isSafeInteger(row.id) || !row.title?.trim() ||
        Date.parse(row.application_deadline) < Date.now()) return [];
      const raw = row.location?.name?.trim() || "Not specified";
      const location = raw.startsWith("IN-") ? raw + ", India" : raw;
      const postedAt = Date.parse(row.first_published);
      return [{
        id: board + "-" + row.id, company, title: row.title.trim(), location,
        description: plain(row.content || ""), applyUrl: link.href,
        ...(Number.isFinite(postedAt) ? { postedAt } : {}),
        workMode: /\bhybrid\b/i.test(location) ? "Hybrid" : /\bremote\b/i.test(location) ? "Remote" :
          /\bon[ -]?site\b/i.test(location) ? "On-site" : "Not specified",
      }];
    } catch { return []; }
  }).sort((a: any,b: any) => (b.postedAt || 0) - (a.postedAt || 0));
}

const cache = new Map<Board, { until: number; request: Promise<ReturnType<typeof listings>> }>();
export function readBoard(board: Board) {
  const entry = cache.get(board);
  if (entry && entry.until > Date.now()) return entry.request;
  const request = fetch("https://boards-api.greenhouse.io/v1/boards/" + board + "/jobs?content=true",
    { signal: AbortSignal.timeout(12500), redirect: "error", credentials: "omit", referrerPolicy: "no-referrer" })
    .then(async response => {
      if (!response.ok) throw new Error("Board unavailable");
      return listings(board, await response.json());
    }).catch(error => { cache.delete(board); throw error; });
  cache.set(board, { until: Date.now() + 600000, request });
  return request;
}
