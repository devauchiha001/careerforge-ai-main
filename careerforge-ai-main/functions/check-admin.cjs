const { test } = require("node:test");
const assert = require("node:assert/strict");
const { getAuth } = require("firebase-admin/auth");
const { adminAccounts, totals } = require("./lib/admin.js");
const token = {admin:true, auth_time:Math.floor(Date.now()/1000)};
const request = {auth:{uid:"staff", token}, data:{}};
const account = {uid:"sample", emailVerified:true, disabled:false, passwordHash:"excluded",
  metadata:{creationTime:new Date().toUTCString(), lastSignInTime:new Date().toUTCString()}};

test("deny signed out and non-admin requests before account reads", async () => {
  await assert.rejects(adminAccounts.run({}), {code:"unauthenticated"});
  await assert.rejects(adminAccounts.run({auth:{token:{admin:"true"}}}), {code:"permission-denied"});
});
test("deny stale claims, disabled accounts and revoked sessions", async t => {
  for (const user of [{}, {disabled:true,customClaims:{admin:true}},
    {customClaims:{admin:true},tokensValidAfterTime:new Date(Date.now()+60000).toUTCString()}]) {
    const stub=t.mock.method(getAuth(),"getUser",async()=>user);
    await assert.rejects(adminAccounts.run(request), {code:"permission-denied"});
    stub.mock.restore();
  }
});
test("counts use all pages, including accounts without a sign-in", async () => {
  const now=Date.now();
  const older={metadata:{lastSignInTime:new Date(now-10*86400000).toUTCString()}};
  const stats=await totals({listUsers:async (_,cursor)=>cursor ? {users:[older,{metadata:{}}]} : {users:[account],pageToken:"next"}},now);
  assert.deepEqual(stats,{count:3,week:1,month:2,asOf:now});
});
test("validate cursors, return only allowlisted fields", async t => {
  t.mock.method(getAuth(),"getUser",async()=>({customClaims:{admin:true}}));
  t.mock.method(getAuth(),"listUsers",async(size,cursor)=>{
    if(size===50) assert.equal(cursor,"next");
    return {users:[account]};
  });
  await assert.rejects(adminAccounts.run({...request,data:{cursor:3}}),{code:"invalid-argument"});
  const page=await adminAccounts.run({...request,data:{cursor:"next"}});
  assert.deepEqual(Object.keys(page.rows[0]).sort(),["created","disabled","email","name","signedIn","uid","verified"]);
  assert.equal(page.next,null);
});
