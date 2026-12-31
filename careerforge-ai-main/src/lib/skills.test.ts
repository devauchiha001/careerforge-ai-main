import { expect, it } from "vitest";
import { analyzeJobMatch } from "./analysis";
import { extractSkills, skillExcerpt } from "./skills";
it("reads older resumes again for support aliases", () => {
  const result = analyzeJobMatch({ text:"Helpdesk, O365, DNS, React", skills:["React"] },
    { jobTitle:"Support", company:"Sample", jobDescription:"Service desk, Microsoft 365, DNS, DHCP" });
  expect(result.matchedSkills).toEqual(["Service Desk","Microsoft 365","DNS"]);
  expect(result.missingSkills).toEqual(["DHCP"]);
});
it("quotes a real alias and respects boundaries", () => {
  expect(skillExcerpt("Configured Office 365", "Microsoft 365")).toContain("Office 365");
  expect(extractSkills("planning DNSSEC advertising")).toEqual([]);
});
