// Synthetic data only. Pin both the SDK and the project to this local emulator.
const assert = require("node:assert/strict");
process.env.FIREBASE_DATABASE_EMULATOR_HOST = "127.0.0.1:9011";
process.env.FIREBASE_CONFIG = JSON.stringify({
  projectId: "demo-cf",
  databaseURL: "https://demo-cf.firebaseio.com",
});
const { expireWorkspaces } = require("./lib/index.js");
const { getDatabase } = require("firebase-admin/database");
const { deleteApp, getApp } = require("firebase-admin/app");
async function check() {
  const users = getDatabase().ref("users");
  const updates = {};
  const old = Date.now() - 100 * 86400000;
  for (let i = 0; i < 12; i++) {
    updates["synthetic-expiry-" + i] = {
      profile: { displayName: "Fixture" },
      versions: { v: { uploadedAt: old } },
      resume: { uploadedAt: Date.now() },
      retention: i === 0 ? null : { since: old, days: 90 },
    };
  }
  await users.update(updates);
  try {
    await expireWorkspaces.run({});
    for (const key of Object.keys(updates)) {
      const snapshot = await users.child(key).get();
      assert.equal(snapshot.hasChild("versions"), key === "synthetic-expiry-0");
      assert.ok(snapshot.hasChild("profile") && snapshot.hasChild("resume"));
    }
    console.log("PASS scheduled expiry across two pages, opted-out account and recent data retained");
  } finally {
    await users.update(Object.fromEntries(Object.keys(updates).map((k) => [k, null])));
  }
}
check().finally(() => deleteApp(getApp()));
