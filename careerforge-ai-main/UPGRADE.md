> Historical V2 notes only. Use [V2.1 release checks](RELEASE-2.1.md) for this branch. No release is authorized.

# CareerForge review build

Use Node 22 for Firebase Functions. Builds and automated tests verified on Node 22.
Copy .env.example to .env and supply the existing web configuration locally.
Run npm ci --ignore-scripts and npm --prefix functions ci --ignore-scripts.
Run npm test, npm run build and npm --prefix functions run build.
Run npm run dev for the app. Never commit .env.

The three employer boards use direct public HTTPS requests from the browser. No Firebase Functions deployment or billing upgrade is required for those sources. Country ordering and resume matching run locally. Requests omit credentials and referrers. Each board downloads its full public response before local paging. The optional employerJobs callable is unused. Deploy Hosting only for this release. The existing Himalayas integration separately depends on himalayasJobs and may be unavailable on Spark. Check Google sign-in and saved jobs on staging before release.

Each board uses its public Greenhouse feed. The browser tab reuses data for ten minutes. The client caches results for six hours, with a manual refresh. Profile country affects order. Each employer supplies up to 15 rows per page. The existing combined feed limit is 200 jobs. Filters apply to loaded pages only. A first publication date is displayed only when supplied. Availability may change. Always check the employer page. No applications are sent.

The offline preview is independent of Firebase. The skill example is a keyword comparison, not an employer score. The animated model is procedural 3D geometry projected into Canvas 2D. There is no external model download.
