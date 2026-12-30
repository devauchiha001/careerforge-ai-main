import { test } from "vitest";
import assert from "node:assert/strict";
import { listings } from "../functions/src/boards";
const row = { id: 13, title: "Support", location: { name: "Chennai" },
  absolute_url: "https://job-boards.greenhouse.io/twilio/jobs/13",
  content: "&lt;p&gt;Help with DNS&lt;/p&gt;", updated_at: "2025-01-01" };
test("only employer links, open dates and valid jobs", () => {
  const jobs = listings("twilio", { jobs: [null, row,
    {...row, absolute_url: row.absolute_url.replace("twilio", "other")},
    {...row, absolute_url: "https://example.com/"},
    {...row, application_deadline: "2020-01-01"}] });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].description, "Help with DNS");
  assert.equal(jobs[0].workMode, "Not specified");
  assert.equal(jobs[0].postedAt, undefined);
});
test("country code and first publication date", () => {
  const [job] = listings("twilio", { jobs: [{...row, location: {name:"IN-Karnataka-Bangalore"}, first_published:"2026-01-12"}] });
  assert.match(job.location, /India/);
  assert.equal(job.postedAt, Date.parse("2026-01-12"));
});
test("malformed boards fail explicitly", () => assert.throws(() => listings("twilio", {})));
