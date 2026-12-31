import { initializeApp } from "firebase-admin/app";
import { getAuth, type UserRecord } from "firebase-admin/auth";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();

export function accountRow(user: UserRecord) {
  return {
    uid: user.uid,
    name: user.displayName || null,
    email: user.email || null,
    verified: user.emailVerified,
    disabled: user.disabled,
    created: user.metadata.creationTime,
    signedIn: user.metadata.lastSignInTime || null,
  };
}

export async function totals(auth: ReturnType<typeof getAuth>, now: number) {
  let count = 0, week = 0, month = 0;
  let cursor: string | undefined;
  do {
    const page = await auth.listUsers(1000, cursor);
    for (const user of page.users) {
      count++;
      const age = now - Date.parse(user.metadata.lastSignInTime);
      if (age <= 7 * 86400000) week++;
      if (age <= 30 * 86400000) month++;
    }
    cursor = page.pageToken;
  } while (cursor);
  return { count, week, month, asOf: now };
}

// Share aggregate refreshes only. Never cache account rows.
let snapshot: { expires: number; result: ReturnType<typeof totals> } | undefined;
function summary() {
  const now = Date.now();
  if (!snapshot || now >= snapshot.expires) {
    const result = totals(getAuth(), now);
    snapshot = { expires: now + 60000, result };
    result.catch(() => { if (snapshot?.result === result) snapshot = undefined; });
  }
  return snapshot.result;
}

export const adminAccounts = onCall({ region: "us-central1", maxInstances: 3 }, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  if (request.auth.token.admin !== true) throw new HttpsError("permission-denied", "Admin access required.");
  const auth = getAuth();
  const caller = await auth.getUser(request.auth.uid);
  if (caller.disabled || caller.customClaims?.admin !== true ||
      request.auth.token.auth_time * 1000 < Date.parse(caller.tokensValidAfterTime || "0")) {
    throw new HttpsError("permission-denied", "Admin access required.");
  }
  const cursor = request.data?.cursor;
  if (cursor !== undefined && (typeof cursor !== "string" || !cursor || cursor.length > 2048)) {
    throw new HttpsError("invalid-argument", "Invalid page.");
  }
  const [page, stats] = await Promise.all([auth.listUsers(50, cursor), summary()]);
  return { rows: page.users.map(accountRow), next: page.pageToken || null, stats };
});
