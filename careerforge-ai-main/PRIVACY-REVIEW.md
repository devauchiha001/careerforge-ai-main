# Release checks for the privacy changes

This is a draft. Do not reuse the original preview script for this change. It is pinned to the previous revision. Do not promote a flagged channel or submit a security review based on tests alone.

## Service owner decisions

- Confirm the legal operator, support address, applicable jurisdictions, minimum age, request handling process, service providers and backup schedules with qualified counsel. The policy and terms are product drafts. A person who cannot sign in still needs a verified support channel. Do not collect identity documents through a public issue.
- The checkbox gates workspace entry. It is not a persistent consent log. The optional theme preference lasts 30 days on the device. The separate Gemini option is off by default for each new draft.
- The active Firebase user can download a JSON copy of the account fields and workspace or request immediate account deletion. Deletion first removes the active database subtree and then the Firebase Auth identity. These are separate operations. If the second fails, retry after signing in. Validate revocation, concurrent sessions, stale sessions and recovery handling before release.
- Cleanup is optional, per account, on workspace open and daily while active. V2.1 adds an optional 03:00 UTC server sweep for inactive accounts and previous versions. It requires separate approval, paid scheduling and operational monitoring. There is no background scheduler on Spark. Records missing timestamps are preserved. Profile fields and imported skills are excluded. Existing inactive records cannot be promised an absolute deletion deadline without server-side enforcement.
- Do not configure Gemini for personal information until the applicable provider terms, retention and data processing arrangements have been reviewed. Generated drafts can be incorrect.
- Verify published privacy disclosures, sign-in redirects, generated external links and the Security Issues report for the actual affected hostname. Do not ask visitors to bypass a warning.

## Assets and code

The hero is procedural Canvas geometry. The favicon and brand use inline vector paths. No commercial photo or avatar download is required. Manrope and Instrument Serif include SIL OFL 1.1 notices. Lucide includes its own license text. React and React DOM declare MIT. Firebase and PDF.js declare Apache 2.0. The build writes installed runtime package notices to dist/third-party.txt. Keep those notices with the distribution. The inventory cannot establish ownership of pre-existing first-party assets or authorize redistribution of third-party job descriptions. Review each provider's terms and attribution before launch.

## Verification

Use a clean npm ci --ignore-scripts, npm test, npm run build, npm audit and a separate install, build and audit in functions. The client uses Node 24. The optional functions package targets Node 22. Use Firebase emulators and temporary accounts for destructive tests. Check keyboard-only navigation, reduced motion, mobile zoom, dark and light contrast, export, cancellation, deletion and retention. Never use a real customer account for deletion testing.
