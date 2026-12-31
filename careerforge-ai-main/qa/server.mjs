// Local only. Each VU owns a separate Firebase client connected to the emulator.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {initializeApp} from 'firebase/app'
import {getDatabase,connectDatabaseEmulator,get,ref} from 'firebase/database'
import {createRequire} from 'node:module'
import {setTimeout as sleep} from 'node:timers/promises'
const require=createRequire(import.meta.url)
const origin="http://127.0.0.1:9011"
process.env.FIREBASE_DATABASE_EMULATOR_HOST="127.0.0.1:9011"
process.env.FIREBASE_CONFIG=JSON.stringify({projectId:"demo-cf",databaseURL:"https://demo-cf.firebaseio.com"})
const rules=await fetch(origin+'/.settings/rules.json?ns=demo-cf',{method:'PUT',headers:{Authorization:'Bearer owner'},body:readFileSync('database.rules.json')})
if(!rules.ok) throw Error('rules')
const src=stripTypeScriptTypes(readFileSync(process.argv.includes('--baseline') ? 'qa/baseline.txt' : 'src/lib/database.ts','utf8'))
const clients=[]
const mock=async skills=>{await sleep(40);return [...skills].reverse()}
const rank=process.argv.includes('--baseline')?async(uid,skills)=>mock(skills):require('../functions/lib/ranking.js').rank
if(!process.argv.includes('--baseline'))require('../functions/lib/admin.js')
for(let i=1;i<=100;i++){
 const uid='sample'+i
 const db=getDatabase(initializeApp({projectId:'demo-cf',databaseURL:'https://demo-cf.firebaseio.com'},uid))
 connectDatabaseEmulator(db,'127.0.0.1',9011,{mockUserToken:{sub:uid,user_id:uid}})
 globalThis.testDb=db
 const mod=await import('data:text/javascript;base64,'+Buffer.from(src.replace('"firebase/database"',JSON.stringify(import.meta.resolve('firebase/database'))).replace('import { database } from "./firebase";','const database=globalThis.testDb;')+'\n//'+uid).toString('base64'))
 clients[i]={db,uid,save:mod.createApplication}
}
createServer(async(req,res)=>{
 try{
 const {uid,db,save}=clients[Number(req.url.slice(1))]
 const input={company:"Sample",role:"Analyst",analysisId:"m1",status:"saved"}
 const [order]=await Promise.all([rank(uid,['Python','SQL'],'coverLetter',mock),save(uid,input),save(uid,input)])
 const count=(await get(ref(db,'users/'+uid+'/applications'))).size
 res.end(JSON.stringify({count,first:order[0]}))
 } catch(e){console.error(e.message);res.writeHead(e.code==='resource-exhausted'?429:500);res.end()}
}).listen(4932,'127.0.0.1',()=>console.log('ready'))
