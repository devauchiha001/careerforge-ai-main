# CareerForge AI · V2.1

A job search workspace for reviewing resume evidence, comparing versions, discovering roles and managing applications. See [release checks](RELEASE-2.1.md) and [admin setup](ADMIN.md).

## Features
- **Google sign-in** (popup, with automatic redirect fallback when popups are blocked)
- **Resume Analyzer** — upload a PDF/TXT or paste text; parsed in the browser, scored on 10 ATS-readiness checks, skills and contact details extracted
- **Job Match** — paste a job description to get a resume/job fit estimate, matched/missing skills, missing keywords and recommendations
- **Application drafts** — edit, save, copy, download DOCX or print to PDF. Six local formats cover outreach, letters, summaries and interview prep. Optional Gemini ranking changes the ordering of confirmed skills only. No generated free text from the model enters a draft.
- **Related Jobs** — employer feeds from Greenhouse, Lever and Ashby alongside Jobicy and Himalayas. Filter by city, experience, freshness, source or salary availability. Confirm dates, eligibility and pay with the original employer.
- **Saved Jobs** — save, annotate, mark as interested/applied, and create or update a corresponding application tracker entry
- **Application Tracker** — create, edit, filter, search and delete applications across Saved → Applied → Interview → Offer / Rejected
- **Career Profile** — editable target roles, country/region/city, preferred locations, work-mode preferences, experience, education, technical skills, and soft skills
- Light / dark mode, fully responsive

## Stack
- React + TypeScript + Vite
- Firebase Authentication (Google) and Realtime Database
- Gemini via authenticated rankSkills callable (see MOTION-REVIEW.md)
- pdf.js for in-browser PDF parsing

## Reviewing a match

1. Upload a resume, then paste a job description of at least 30 words. Review the highlighted clauses. The English dictionary and context rules are conservative heuristics. Unqualified mentions default to required in job posts. Correct classifications before drafting.
2. Required terms carry two points and preferred terms one. Only confirmed terms contribute to earned skill points. The score combines 70% skill coverage and 30% keyword overlap when both exist. A sole measure receives full weight. An empty comparison currently scores zero.
3. Recalculate to save a new match. Changes belong to that match only. Confirming a missing skill is a user assertion. CareerForge cannot verify it independently.
4. Replacing a resume archives the previous text and checks. Use version history to compare. Old matches require recalculation before drafting. Deleting the resume also deletes earlier versions. Analyses, archived drafts, applications and imported profile fields have separate lifecycles.
5. Set a follow-up date in the application editor. Due reminders appear inside Overview. Timeline shows recorded changes and can undo the most recent status transition. No email or push notifications are sent.

## Architecture
- Pages in `src/pages` use shared components from `src/components` and application state/routing from `src/hooks`.
- Firebase Auth and Realtime Database logic live in `src/lib`; per-user data is stored below `users/{uid}`.
- Job discovery is modular under `src/services/jobs/providers`; provider-specific adapters normalize real feeds into `JobPosting`. `jobSearch.ts` aggregates providers, isolates failures, deduplicates records, and caches pages. Jobicy is fetched from the browser; Himalayas is fetched by the authenticated Firebase callable function because its API blocks browser CORS.
- Public employer feeds include ChargePoint, Twilio, Datadog, GitLab, Cloudflare and Stripe via Greenhouse, Veeva via Lever and Notion via Ashby. The browser downloads public feeds directly. Availability and browser origin policies vary. Jobicy and Himalayas are additional providers.
- Profile location, work-mode, experience, education, skills, role, and seniority preferences inform ranking. Location and source filters run locally. “Eligibility not verified” means the source did not establish the user's right to work from their selected location; users should verify on the source listing.
- CareerForge Match Score separately weighs skills (24%), job-title similarity (14%), keywords (14%), experience (10%), education (8%), location (12%), work mode (10%), and seniority compatibility (8%). It is a transparent heuristic, not an employer ATS score. Missing requirement data receives a neutral score.
- The browser caches the public feed for six hours to reduce requests. More provider pages are loaded only when the user requests them. Search filters and ranking run locally; resume/profile data is not sent to the job feed provider.

## Development
```bash
npm ci
npm run dev        # http://localhost:5173
npm run typecheck && npm run build
npm test
```

## Environment
Copy `.env.example` to `.env` and add your Firebase web-app configuration. If required variables are missing, the app shows a setup screen instead of crashing.

Related Jobs does not require a job-provider API key. Jobicy is called directly; Himalayas requires the authenticated Firebase Function deployed below because the browser is blocked by CORS. Job availability, licensing scope, and geographic coverage depend on the providers' current terms and listings. Salary is displayed/sorted only when the source provides it; reported salary sorting does not convert currencies.

## Firebase setup
1. **Authentication** → Sign-in method → enable **Google**. Add your deployed domain under *Authorized domains*.
2. **Realtime Database** → create a database, then deploy the included rules (each user can only access `users/{their uid}`). Deploy the Himalayas adapter function with the rules:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use <your-project-id>
   npm --prefix functions install
   firebase deploy --only functions,database
   ```
   The callable is in `functions/src/index.ts`, requires Firebase Authentication, validates pagination cursors, and has bounded request timeouts and instance count. It uses the public Himalayas endpoint and has no API key. Cloud Functions deployment may require a billing-enabled Firebase plan and incur usage charges; check your project plan before deployment.
3. *(Optional)* Configure the server-only ranking function only following a privacy review. The exact application prompt is available before opt-in. Every new draft starts with local generation selected.
4. *(Optional)* Deploy hosting: `npm run build && firebase deploy --only hosting`.

## Data model (Realtime Database)
```
users/{uid}/profile            displayName, headline, targetRoles[], country, region, city, preferredLocations[], remotePreference,
                               experienceLevel, yearsExperience, education, technicalSkills[], softSkills[]
users/{uid}/versions/{id}      previous resume snapshots
users/{uid}/resume             versionId, fileName, text, skills[], score, checks[], contact
users/{uid}/analyses/{id}      versionId, jobTitle, company, score, review[], generated docs with versionId
users/{uid}/applications/{id}  versionId, company, role, status, timeline[], followUp, url, location, appliedOn, notes
users/{uid}/savedJobs/{jobId}  normalized public listing, status, notes, savedAt, updatedAt
```

## Security and data handling
- Never commit `.env` or service-account credentials. Firebase browser configuration is client-visible; Realtime Database rules enforce per-UID access.
- Deploy the updated `database.rules.json` after changing the database schema so users can save jobs.
- Only the draft type, ranking instructions and dictionary names of confirmed matches enter the optional model prompt. Firebase transports its own service metadata. Raw files, names, contact fields and descriptions are excluded. Review edits before sharing.
- Job listings and posting/application links come from the named providers. The app does not scrape job boards or generate job listings. Some provider links lead to the provider listing page rather than directly to an employer application form.
- No job-provider API key is used or required. Do not create `VITE_JOBICY_API_KEY` or a Himalayas key variable. `.env.example` lists Firebase variable names with blank values; never copy real credentials into source control.
- Himalayas terms were not independently re-reviewed against the user's license document; implementation assumes the user's confirmed permission covers display, attribution, and the six-hour browser cache. Confirm that its scope includes the actual deployment, audience, and content fields.

## Current limitations
- City filters operate on loaded listings. Known major Indian cities are prioritized for direct feeds. A listed closing date or explicit removal can exclude an opening. Missing metadata cannot establish that a role is still open. Entry-level filters estimate minimum experience from published text.
- Himalayas requests require a deployed Firebase Function and authenticated user. This local source/build check does not prove the function has been deployed or that authenticated live integration works.
- Verify eligibility on the original posting. Remote work does not imply worldwide eligibility.
- Pasted text matching and job discovery use different estimates. Neither predicts ATS acceptance or a hiring outcome.
- Firebase rules must be deployed using `firebase deploy --only database`; successful local build does not prove remote Firebase access or rules behavior.
- Job availability and URLs can change at the source. Always confirm details and eligibility on the original listing.
- The browser cache is device-local, while saved-job records are stored in the signed-in user's Firebase workspace.
