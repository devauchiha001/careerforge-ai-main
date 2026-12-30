import { expect, it } from "vitest";
import { DAY, purgeExpired } from "./retention";
const now = 200 * DAY;
const data = () => ({
  retention: { days: 30, since: 170 * DAY },
  profile: { displayName: "Test" },
  resume: { uploadedAt: DAY },
  applications: { old: { updatedAt: 170 * DAY }, keep: { updatedAt: 171 * DAY } },
  savedJobs: { recent: { createdAt: 179 * DAY } },
  analyses: {
    old: { createdAt: DAY },
    fresh: { createdAt: DAY, generated: { draft: { createdAt: 190 * DAY } } },
  },
});
it("preserves profile, active drafts and recent jobs", () => {
  const d = data();
  expect(purgeExpired(d, now)).toEqual({
    profile: d.profile,
    retention: d.retention,
    analyses: { fresh: d.analyses.fresh },
    savedJobs: d.savedJobs,
    applications: { keep: d.applications.keep },
  });
  expect(purgeExpired(d, now)).toBeUndefined();
});
it("requires activation and a full grace period", () => {
  expect(purgeExpired({ ...data(), retention: undefined }, now)).toBeUndefined();
  expect(purgeExpired(data(), now - 1)).toBeUndefined();
  expect(purgeExpired({ ...data(), retention: { days: 90, since: 160 * DAY } }, now)).toBeUndefined();
  expect(purgeExpired({ ...data(), retention: { days: 1, since: 0 } }, now)).toBeUndefined();
});
