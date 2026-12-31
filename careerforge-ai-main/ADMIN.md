# Account activity

Start from the folder containing firebase.json. Use Node 22 for the deployed functions.
Copy .env.example to .env and supply your own Firebase web configuration locally.

    npm ci
    npm --prefix functions ci
    npm test
    npm run build
    npm --prefix functions run build
    node functions/check-admin.cjs

The last command runs four isolated Node checks with mocked Firebase Auth. The frontend tests use Vitest.

## Activation

Use a separate staging project with Firebase Auth and Functions enabled. Confirm billing support for deploying Cloud Functions and permissions for the function's service account to read Firebase Auth users. No database rule changes are needed. Review the existing PRIVACY-REVIEW.md before any public release. Deploy the adminAccounts callable to the same project as the client before publishing the rebuilt frontend. For example, with the Firebase CLI and the actual staging project ID, run

    firebase deploy --only functions:adminAccounts --project YOUR_STAGING_ID

Grant the boolean admin custom claim only to a verified staff UID using a trusted Firebase Admin SDK environment. Confirm the project and UID independently. Preserve existing claims. Never ship privileged credentials in the frontend.

    const account = await auth.getUser(verifiedStaffUid);
    await auth.setCustomUserClaims(account.uid, { ...account.customClaims, admin: true });

Here auth is the initialized Admin SDK Auth instance. To revoke, remove the admin property from a copy of the existing claims, save the remaining claims, then revoke refresh tokens. Staff should sign in again after changes. The callable rechecks the current record on every request. Previously displayed data may remain visible until navigating away or signing out.

Open the workspace and select Admin (#/admin). Confirm a regular user cannot see the link or retrieve the directory. Verify against disposable accounts before enabling production. No admin was assigned by this change.

## Metrics and scale

Counts include registered Auth accounts including disabled records. Seven and thirty day windows use the latest sign-in timestamp, not live presence or continuous session activity. Directory pages return 50 records. Aggregate counts scan Auth in batches of 1,000 and cache numbers only for one minute per warm function instance. For large deployments replace this scan with scheduled aggregates before latency or Auth quotas become a concern. The page does not read other users' workspace data.
