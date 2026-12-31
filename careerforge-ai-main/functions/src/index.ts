import { onCall, HttpsError } from "firebase-functions/v2/https";

const HIMALAYAS_API = "https://himalayas.app/jobs/api";

export const himalayasJobs = onCall(
  {
    region: "us-central1",
    timeoutSeconds: 20,
    memory: "256MiB",
    maxInstances: 10,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in to search job listings.");
    }
    const cursor = request.data && typeof request.data === "object"
      ? (request.data as { cursor?: unknown }).cursor
      : undefined;
    if (cursor !== undefined && (typeof cursor !== "string" || cursor.length > 512)) {
      throw new HttpsError("invalid-argument", "The job page cursor is invalid.");
    }

    const url = new URL(HIMALAYAS_API);
    url.searchParams.set("limit", "50");
    if (cursor) url.searchParams.set("cursor", cursor);
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        console.error(`Himalayas API returned HTTP ${response.status}.`);
        throw new HttpsError("unavailable", "Himalayas job listings are temporarily unavailable.");
      }
      const body: unknown = await response.json();
      if (!body || typeof body !== "object" || !("jobs" in body) || !Array.isArray(body.jobs)) {
        console.error("Himalayas API returned a malformed response.");
        throw new HttpsError("unavailable", "Himalayas returned an unexpected job-feed response.");
      }
      return body;
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      console.error("Himalayas API request failed.");
      throw new HttpsError("unavailable", "Could not reach Himalayas. Try again later.");
    }
  },
);

import { boards, readBoard, type Board } from "./boards.js";

export const employerJobs = onCall(
  { region: "us-central1", timeoutSeconds: 20, memory: "512MiB", maxInstances: 5, concurrency: 12 },
  async request => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to browse jobs.");
    const { board, offset = 0, country = "" } = request.data ?? {};
    if (typeof board !== "string" || !Object.hasOwn(boards, board) ||
        !Number.isSafeInteger(offset) || offset < 0 || typeof country !== "string" || country.length > 100)
      throw new HttpsError("invalid-argument", "Invalid board or page.");
    try {
      const jobs = [...await readBoard(board as Board)];
      const preferred = country.trim().toLowerCase();
      if (preferred) jobs.sort((a,b) => Number(b.location.toLowerCase().includes(preferred)) -
        Number(a.location.toLowerCase().includes(preferred)));
      return { jobs: jobs.slice(offset, offset + 15), hasMore: jobs.length > offset + 15 };
    } catch { throw new HttpsError("unavailable", "Employer board unavailable."); }
  }
);
export { adminAccounts } from "./admin.js";

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getDatabase } from "firebase-admin/database";
import { purgeExpired } from "./retention.js";

// Read one bounded batch at a time. Re-evaluate the current policy inside
// the transaction so a concurrent opt-out or a new upload isn't overwritten.
export const expireWorkspaces = onSchedule({
  schedule:"every day 03:00", timeZone:"UTC", timeoutSeconds:540, maxInstances:1, retryCount:2,
}, async ()=>{
  const limits=getDatabase().ref("rankLimits");
  const expired=await limits.orderByKey().endAt(String(Math.floor(Date.now()/60000)-2)).get();
  const removals:Record<string,null>={};
  expired.forEach(item=>{removals[item.key!]=null;});
  if(Object.keys(removals).length) await limits.update(removals);
  const users=getDatabase().ref("users");
  const now=Date.now();
  let cursor="";
  do {
    const query=users.orderByKey();
    const page=await (cursor ? query.startAfter(cursor) : query).limitToFirst(10).get();
    const keys:string[]=[];
    page.forEach(child=>{keys.push(child.key!);});
    for(const key of keys) {
      if(!purgeExpired(page.child(key).val(),now)) continue;
      await users.child(key).transaction(data=>data===null ? null : purgeExpired(data,now));
    }
    cursor=keys.length===10 ? keys[keys.length-1] : "";
  } while(cursor);
});

export { rankSkills } from "./ranking.js";
