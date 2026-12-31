import { useMemo, useState } from "react";
import {Opening} from "../components/Opening";
import { Brand } from "../components/ui";
import {Action,Drum,Journey,ThemeGlyph} from "../components/Motion";
import Folio from "../components/Folio";
import type { Theme } from "../hooks/hooks";
import { confirmedSkills, reviewSkills } from "../lib/skills";

const roles = [
  ["IT Support", "Helpdesk, DNS, Windows Server", "Service desk, DNS, DHCP, Windows Server"],
  ["Frontend", "JavaScript, React, CSS", "React, TypeScript, CSS, Git"],
  ["Cloud Support", "Linux, Bash, AWS", "Linux, AWS, Docker, TCP/IP"],
  ["Data analyst", "SQL, Excel, Python", "SQL, Tableau, Excel, Python"],
  ["Backend", "Java, Git, Docker", "Java, PostgreSQL, Docker, Git"],
];

type Props = { onSignIn: () => void; loading: boolean; theme: Theme; onToggleTheme: () => void };

export default function Landing({ onSignIn, loading, theme, onToggleTheme }: Props) {
  return <div className="press" id="top">
    <a className="skip" href="#intro">Skip to content</a><nav><a href="#top"><Brand /></a><a href="#sample">Try a match</a><a href="#sources">Job sources</a>
      <button className="icon-btn theme-toggle" onClick={onToggleTheme} aria-label="Switch theme"><ThemeGlyph dark={theme==="dark"}/></button>
      <button disabled={loading} onClick={onSignIn}>Sign in</button>
    </nav>
    <main id="intro" tabIndex={-1}>
      <section className="cover">
        <div>
          <span className="slug">Job search workspace</span>
          <h1>{["Find","your","next","role."].map((w,i)=><span key={w}>{i===2&&<br/>}{i%2===1&&" "}<span className="mask"><span style={{animationDelay:"calc(var(--entry, 0ms) + "+i*55+"ms)"}}>{i>1?<em>{w}</em>:w}</span></span></span>)}</h1>
          <p>Compare your resume with a job description, find openings and track your applications.</p>
          <div className="cover-actions">
            <Action onClick={onSignIn} disabled={loading}>{loading ? "Signing in…" : "Get started"}</Action>
            <a href="#sample">Try a sample</a>
          </div>
        </div>
        <figure><Folio/></figure>
      </section>
      <Sample/>
      <Journey/>
      <section id="sources" className="proof">
        <div><span className="slug">Job sources</span><h2>Find the <em>listing.</em></h2>
          <p>Filter by employer, then check the original listing for location, eligibility and closing dates.</p></div>
        <div className="sources"><Drum/><strong>Company career boards</strong><p>ChargePoint · Twilio · Datadog · Stripe · Cloudflare · GitLab · Veeva · Notion</p>
          <strong>Remote job boards</strong><p>Himalayas · Jobicy (subject to availability)</p>
          <Action onClick={onSignIn} disabled={loading}>Open workspace</Action></div>
      </section>
    </main>
    <footer><Brand/><a href="/third-party.txt">Licenses</a><a href="#top">Back to top ↑</a></footer>
    <Opening/>
  </div>;
}

function Sample(){
  const [role, setRole] = useState(0);
  const [resume,setResume] = useState(roles[0][1]);
  const [job,setJob] = useState(roles[0][2]);
  const skills = useMemo(() => confirmedSkills(resume), [resume]);
  const required = useMemo(() => reviewSkills("",job).map(r=>r.skill), [job]);
  const match = required.filter(s => skills.includes(s));
  const missing = required.filter(s => !skills.includes(s));
  return <section className="proof" id="sample">
        <div><span className="slug">Resume check</span>
          <h2>See what <em>fits.</em></h2>
          <p>Edit either list to see which skills match. Your changes stay in this browser.</p>
          <div className="role-picks">{roles.map(([title,r,j],i) => <button key={title} aria-pressed={role===i} onClick={event=>{
            event.currentTarget.scrollIntoView({inline:"center", block:"nearest"});
            setRole(i);setResume(r);setJob(j)}}>{title}</button>)}</div>
        </div>
        <div className="proof-sheet">
          <label>Resume skills<textarea maxLength={2000} value={resume} onChange={e=>{setRole(-1);setResume(e.target.value)}}/></label>
          <label>Job requirements<textarea maxLength={2000} value={job} onChange={e=>{setRole(-1);setJob(e.target.value)}}/></label>
          <div aria-live="polite">{required.length ? <><strong>{match.length} of {required.length} detected skills match</strong>
            <p>Found · {match.join(", ") || "None"}</p><p>Not found · {missing.join(", ") || "None"}</p></> : "Enter a recognized skill such as DNS or React."}</div>
        </div>
      </section>;
}
