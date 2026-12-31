import http from 'k6/http';
import {check} from 'k6';
export const options={scenarios:{simultaneous:{executor:'per-vu-iterations',vus:100,iterations:1,maxDuration:'90s'}},thresholds:{checks:['rate==1'],http_req_failed:['rate==0']}};
export default function(){
 const r=http.post('http://127.0.0.1:4932/'+__VU,null,{timeout:'60s'});
 check(r,{'request completed':r=>r.status===200,'one record after retry':r=>r.status===200&&r.json('count')===1,'mock ranking':r=>r.status===200&&r.json('first')==='SQL'});
}
