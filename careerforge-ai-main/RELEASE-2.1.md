# V2.1 release checklist

Review branch only. Do not promote the old preview script. No merge, Firebase preview, cloud privilege change or production deployment is included.

## Reproduce validation

From the application directory, use Node 22 and a clean working copy. The Firebase web SDK declares newer Node engines for several packages. npm printed warnings under 22.24.0. Success on this configuration does not establish vendor support.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm audit --audit-level=high
npm --prefix functions ci
npm --prefix functions run build
npm --prefix functions audit --audit-level=high
node --test functions/check-admin.cjs
```

For the next two checks, start a disposable Realtime Database emulator at 127.0.0.1 port 9011. Use an isolated namespace named demo-cf. These scripts replace emulator rules and create and remove synthetic test keys. Do not point them at shared data.

```sh
node scripts/check-rules.mjs
node functions/check-expiry.cjs
```

## Verified locally

- [x] Regressions cover denials, positive matches, learning, uncertainty, mixed clauses, waived requirements, weighting, corrections, prompt minimization and mismatched versions.
- [x] No-contact and no-model-text safeguards tested with synthetic input. Review any corrections and manual edits before use.
- [x] Mocked authentication and account erasure cover inadequate privileges, revoked sessions, stale sign-in, failed removal and retry after partial failure.
- [x] Emulator denies anonymous and cross-user access, disallows invalid policy and version records, accepts owner deletion and exercises the scheduled handler across multiple batches.
- [x] Chromium with a synthetic dashboard user and emulated data tested at 1440×900, 768×1024 and 390×844. Review scores, edit draft, export, track, undo status, correct, replace, compare and recalculate. Check Escape and focus return on smaller screens.
- [x] Automated axe checks of dashboard and match detail with selected WCAG A/AA tags. Screen reader and physical device coverage remain open.

## Before any separately approved release

- [ ] Verify Firebase Google sign-in, per-user rules, admin revocation, simultaneous tabs and identity deletion with dedicated non-production accounts. Recheck operation recovery and backup policy. Confirm no sensitive logs.
- [ ] Verify scheduler availability, operator consent, billing, monitoring and database size. The 03:00 UTC sweep uses ten-user batches, processes opted-in records after a full grace period and preserves records with missing timestamps. Confirm completion within timeout. No inactive-account deadline is guaranteed until enabled and monitored.
- [ ] Confirm provider terms, CORS, rate limits, listing availability and date/pay semantics. Check one real permitted link per provider without applying. Direct feeds may be large. Test slow networks and failures.
- [ ] Review displayed consent and network payload with the approved Gemini configuration. Treat generated documents as editable drafts. Confirm each opt-in is single-use.
- [ ] Verify imported profile fields after deletion, legacy matches, follow-up dates across time zones, edits across tabs, keyboard navigation, contrast, zoom, screen readers, Safari, Firefox and mobile devices.
- [ ] Resolve SDK runtime support with the deployment owner. Review hosting, storage growth and any migration from V2. Preserve the previous revision and confirm rollback procedures. A rollback cannot recover records actually purged.
