import { createHash } from "node:crypto";
import { getDatabase } from "firebase-admin/database";
import { defineSecret, defineString } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { names } from "./skillNames.js";

const key = defineSecret("GEMINI_API_KEY");
const model = defineString("GEMINI_MODEL", {default:"gemini-3.5-flash"});
const kinds = ["coverLetter","recruiterMessage","summary","interview","applicationIntro","whyHire"];

async function order(skills:string[],kind:string):Promise<string[]> {
  const prompt = JSON.stringify({
    task:"Order these skills for the draft. Return only a JSON array of the same strings.",
    kind,skills
  },null,2);
  const url = "https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model.value())+":generateContent";
  const response = await fetch(url,{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
    headers:{"Content-Type":"application/json","x-goog-api-key":key.value()},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json"}})
  });
  if(!response.ok) throw Error("Provider unavailable");
  return JSON.parse((await response.json()).candidates[0].content.parts[0].text);
}

export async function rank(uid:string|undefined,skills:string[],kind:string,provider=order){
  if(!uid) throw new HttpsError("unauthenticated","Sign in to rank skills.");
  if(!kinds.includes(kind)||!Array.isArray(skills)||skills.length>names.size||
    new Set(skills).size!==skills.length||skills.some(s=>!names.has(s)))
    throw new HttpsError("invalid-argument","Use recognized skill names only.");
  if(!skills.length) return [];
  // One server-only counter per user and UTC minute, shared by all instances.
  const bucket=Math.floor(Date.now()/60000);
  const path=getDatabase().ref("rankLimits/"+bucket+"/"+createHash("sha256").update(bucket+"-"+uid).digest("hex"));
  const tx=await path.transaction(n=>(n??0)<6?(n??0)+1:undefined);
  if(!tx.committed) throw new HttpsError("resource-exhausted","Try again next minute.");
  try {
    const result=await provider(skills,kind);
    if(!Array.isArray(result)||result.length!==skills.length||new Set(result).size!==skills.length||
      result.some(s=>!skills.includes(s))) throw Error();
    return result;
  }catch{
    throw new HttpsError("unavailable","Skill ranking unavailable. Use a local draft.");
  }
}
export const rankSkills=onCall({secrets:[key],region:"us-central1",timeoutSeconds:20,maxInstances:5,concurrency:30},
  request=>rank(request.auth?.uid,request.data?.skills,request.data?.kind));
