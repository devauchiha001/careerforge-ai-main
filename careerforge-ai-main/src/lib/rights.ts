import { deleteUser, type User } from "firebase/auth";
import { get, ref, remove, runTransaction, set, serverTimestamp } from "firebase/database";
import { database } from "./firebase";
import { purgeExpired } from "./retention";
import { clearOptional } from "./storage";
const root = (user: User) => ref(database, "users/" + user.uid);

export async function cleanup(user: User) {
  if (!(await get(policyRef(user))).exists()) return;
  const path = root(user);
  const [snapshot, offset] = await Promise.all([get(path), get(ref(database, ".info/serverTimeOffset"))]);
  const now = Date.now() + Number(offset.val() || 0);
  if (purgeExpired(snapshot.val(), now))
    await runTransaction(path, (data) => purgeExpired(data, now), { applyLocally: false });
}
export const readLimit = (user: User) => get(policyRef(user));
export function policyRef(user: User) {
  return ref(database, "users/" + user.uid + "/retention");
}
export async function setLimit(user: User, days: number) {
  await set(policyRef(user), days ? { days, since: serverTimestamp() } : null);
}
export async function exportData(user: User) {
  const workspace = (await get(root(user))).val();
  const { uid, email, displayName, photoURL, metadata } = user;
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            account: {
              uid,
              email,
              displayName,
              photoURL,
              created: metadata.creationTime,
              lastSignIn: metadata.lastSignInTime,
            },
            workspace,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "CareerForge-data.json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function erase(user: User) {
  const token = await user.getIdTokenResult(true);
  if (!Number.isFinite(Date.parse(token.authTime)) || Math.abs(Date.now() - Date.parse(token.authTime)) > 240000)
    throw Error("Sign out and sign back in before deleting. No records removed.");
  try {
    await remove(root(user));
  } catch {
    throw Error("Could not confirm workspace removal. Check your connection and try again.");
  }
  clearOptional();
  try {
    await deleteUser(user);
  } catch {
    throw Error("Workspace removed. Account deletion unconfirmed. Sign in again and retry deletion.");
  }
}
