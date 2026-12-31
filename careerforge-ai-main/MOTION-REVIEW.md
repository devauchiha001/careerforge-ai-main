# CareerForge motion and safety review

Based on devauchiha001/careerforge-ai-main staging/careerforge-v2 at 3483a406e18e5d7a92b4fbc860fed22079726741. This is an isolated source snapshot. The optional review/changes.patch applies inside the nested careerforge-ai-main app directory of that commit. Use either the snapshot or the patch. No cloud deployment was made.

## Run locally
Use Node 22.24.0. Run npm ci and npm --prefix functions ci. Copy .env.example to .env.local and supply the public web configuration of an isolated Firebase project. Restrict the public browser identifier by API and allowed referrers. Run npm test, npm --prefix functions run build, npm run build and npm run preview. Do not use production data in tests.

Optional skill ranking needs the Firebase Secret Manager binding GEMINI_API_KEY in the intended project and a supported GEMINI_MODEL configured for Functions. Verify model availability before release. Never put a provider key in VITE variables. The callable requires Firebase auth and accepts only listed skills and a draft type. Six attempts per UID per UTC minute are allowed across instances. The provider timeout is 10 seconds. A local draft is available on failure. No live provider was tested. The browser still uses public Firebase configuration for login and database access.

## What to try
Scroll through the editable sample and four-step walkthrough, then the company sources drum. Board marks are custom initials. Try the keyboard and reduced motion. Theme persistence follows Remember theme in Cookie preferences. Supported browsers use the circular view transition. Older browsers switch immediately. Open a saved job match to see the shared header transition. Copy a saved draft to see the clipboard states. The videos cover the landing page only.

## Measurements
Local emulators and synthetic accounts only. No hosted staging endpoint was configured. Each k6 user made one request with two simultaneous saves of the same match and one 40 ms mocked ranking. The updated path includes a real emulated quota transaction. This checks application logic through a loopback adapter, excluding external HTTP auth, cloud cold starts and provider capacity.

| Measure | Before | Updated |
|---|---:|---:|
| Users with one record after two saves | 0/100 | 100/100 |
| Successful HTTP requests | 100/100 | 100/100 |
| k6 checks | 200/300 | 300/300 |
| Paired p95 | 3.40 s | 7.33 s |
| Lighthouse mobile performance | 48 | 58 |
| Accessibility | 96 | 96 |
| Speed index | 3.3 s | 2.2 s |
| Largest contentful paint | 5.6 s | 6.0 s |
| Blocking time | 140,750 ms | 860 ms |
| Transfer | 632 KiB | 759 KiB |

Single Lighthouse samples on a shared runner. The extreme initial blocking result should be retested. These samples preceded the final in-flight save coalescing change. The motion library is a separate initial chunk. The hero canvas has a capped resolution and stops when idle. No raster content images required conversion. Startup bytes, LCP and save latency remain concerns. No timeouts, unexpected 429s, connection exhaustion or crashes reproduced. A separate quota check rejected the seventh attempt. Run sustained hosted staging tests before release. Do not infer production capacity from these results.

## Reproduce
With Java, k6 and DB_JAR set to the local Firebase Realtime Database emulator jar, run these individually from the app root on a free port 9011.

    bash qa/security.sh local
    bash qa/load.sh baseline
    bash qa/load.sh paired

The baseline uses the original database module fixture and intentionally fails the uniqueness threshold. The other mode uses the updated module. See qa/results for local logs. Each run needs a fresh emulator. The tests include unauthenticated and cross-account read, edit and deletion denial. The separate Chromium smoke test used synthetic data, local Auth and Database emulators and no remote provider.

A pattern scan of 165 reachable historical blobs over 10 commits and local source and build outputs found no confirmed private credential. The invalid-api-key error text matched the scanner. Patterns cannot prove absence. Production bundles, provider logs and unreachable history were outside scope. No credentials were changed. Have a security reviewer check project permissions and key restrictions before release.

## Phase 3 follow-up

The results above describe Phase 2. This branch also defers Firebase for fresh visits, scopes workspace consent to the account, changes the pseudonymous rate-limit key every minute and restores mobile section links. Returning Firebase sessions still initialize on load.

The next local mobile Lighthouse sample scored 64 for performance and 96 for accessibility. Transfer fell from 759 to 525 KiB and largest contentful paint fell from 6.0 to 4.1 seconds. Total blocking time went from 860 to 1,030 ms. The 100-user local mock rerun passed 300 checks with zero HTTP failures and a p95 of 4.71 seconds. These are individual lab runs, not guarantees of production performance. The live authentication provider, provider latency and hosted database capacity still require staging verification.

For a fresh visit, verify that the Firebase chunk is absent from network requests until sign-in. At 320, 360, 390, 760, 768, 960 and 1366 pixels check the two section anchors and the brand return link. In a signed-in mobile workspace, select the current page twice and verify that the drawer closes on each selection.
