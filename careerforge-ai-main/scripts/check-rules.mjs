// Requires a running local Realtime Database emulator. Never uses production credentials.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import { getDatabase, connectDatabaseEmulator, ref, set, get, remove } from "firebase/database";
const host = "127.0.0.1",
  port = 9011,
  projectId = "demo-cf";
const response = await fetch("http://127.0.0.1:9011/.settings/rules.json?ns=demo-cf", {
  method: "PUT",
  headers: { Authorization: "Bearer owner" },
  body: await readFile("database.rules.json", "utf8"),
});
assert.equal(response.status, 200);
const apps = [];
function client(uid) {
  const app = initializeApp({ projectId, databaseURL: "https://demo-cf.firebaseio.com" }, uid || "guest");
  apps.push(app);
  const db = getDatabase(app);
  connectDatabaseEmulator(db, host, port, uid ? { mockUserToken: { sub: uid, user_id: uid } } : {});
  return db;
}
const owner = client("test-owner"),
  other = client("test-other"),
  guest = client();
const path = "users/test-owner";
try {
  await set(ref(owner, path), { profile: { displayName: "Synthetic" } });
  assert.equal((await get(ref(owner, path + "/profile/displayName"))).val(), "Synthetic");
  for (const db of [guest, other]) {
    await assert.rejects(remove(ref(db, path)), /permission/i);
    await assert.rejects(remove(ref(db, path + "/profile/displayName")), /permission/i);
    assert.equal((await get(ref(owner,path+"/profile/displayName"))).val(),"Synthetic");
    await assert.rejects(get(ref(db, path)), /permission/i);
    await assert.rejects(set(ref(db, path + "/profile/displayName"), "Forbidden"), /permission/i);
  }
  await assert.rejects(get(ref(owner, "users")), /permission/i);
  await assert.rejects(set(ref(owner, path + "/retention"), { days: 1, since: 0 }), /permission/i);
  await set(ref(owner, path + "/retention"), { days: 30, since: { ".sv": "timestamp" } });
  await assert.rejects(
    set(ref(owner, path + "/versions/test"), { versionId: "wrong", text: "x", fileName: "test", uploadedAt: 10 }),
    /permission/i,
  );
  await assert.rejects(set(ref(owner, "rankLimits/1/test-owner"), 1), /permission/i);
  await remove(ref(owner, path));
  assert.equal((await get(ref(owner, path))).exists(), false);
  console.log("PASS: owner access, anonymous and cross-user denial, root denial, policy, version and deletion");
} finally {
  await Promise.all(apps.map(deleteApp));
}
