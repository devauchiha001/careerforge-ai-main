import {useEffect,useRef,useState,type ReactNode} from "react";
import {AnimatePresence,motion,useMotionValue,useReducedMotion,useSpring} from "framer-motion";
import {ArrowUpRight,Check,LoaderCircle} from "lucide-react";

export function ThemeGlyph({dark}:{dark:boolean}){
  const reduce=useReducedMotion();
  return <motion.svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden initial={false} animate={{rotate:dark?0:360}} transition={{duration:reduce?0:.6}}>
    <motion.path initial={false} animate={{d:dark?"M12 6 A6 6 0 1 0 18 12 Q18 6 12 6Z":"M10 3 A9 9 0 1 0 21 14 Q9 16 10 3Z"}} transition={{duration:reduce?0:.55}}/>
    <motion.g initial={false} animate={{opacity:dark?1:0}} transition={{duration:reduce?0:.25}}>{Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+45*i+' 12 12)'} d="M12 1v2"/>)}</motion.g>
  </motion.svg>
}

export function Action({children,onClick,disabled,liquid=false}:{children:ReactNode;onClick:()=>void;disabled:boolean;liquid?:boolean}){
  const reduce=useReducedMotion();
  const x=useSpring(0,{stiffness:220,damping:18}),y=useSpring(0,{stiffness:220,damping:18});
  return <motion.button disabled={disabled} className={'print-button kinetic '+(liquid?'liquid':'shine')} style={{x,y}}
    onPointerEnter={e=>{
      const box=e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--ox',e.clientX-box.left+'px');
      e.currentTarget.style.setProperty('--oy',e.clientY-box.top+'px');
    }}
    onPointerMove={e=>{
      if(reduce||e.pointerType!=='mouse')return;
      const b=e.currentTarget.getBoundingClientRect();
      x.set((e.clientX-b.left-b.width/2)*.09);y.set((e.clientY-b.top-b.height/2)*.18)
    }} onPointerLeave={()=>{x.set(0);y.set(0)}} whileTap={reduce?{}:{scale:.95}} transition={{type:'spring',stiffness:480,damping:15}}
    onClick={e=>{
      if(!reduce){
        const b=e.currentTarget.getBoundingClientRect(),dot=e.currentTarget.querySelector('i')!;
        dot.style.left=(e.detail?e.clientX-b.left:b.width/2)+'px';
        dot.style.top=(e.detail?e.clientY-b.top:b.height/2)+'px';
        dot.animate([{transform:'scale(0)',opacity:.45},{transform:'scale(1)',opacity:0}],{duration:500});
      }
      onClick()
    }}><i aria-hidden/><span>{children}</span><ArrowUpRight size={18}/></motion.button>
}

export function CopyButton({text}:{text:string}){
  const [state,set]=useState('Copy saved');
  const timer=useRef<number>(0);
  const reduce=useReducedMotion();
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  return <motion.button className="btn btn-secondary btn-sm" layout={reduce?false:"size"} disabled={state==='Copying'} aria-live="polite"
    onClick={async()=>{
      set('Copying');
      try{
        await Promise.all([navigator.clipboard.writeText(text),new Promise(r=>setTimeout(r,reduce?0:340))]);
        set('Done');timer.current=window.setTimeout(()=>set('Copy saved'),1800)
      }catch{set('Retry copy')}
    }}>
    {state==='Copying'?<LoaderCircle aria-label="Copying" size={16} className="spin"/>:<>{state==='Done'&&<motion.svg width="16" height="16" viewBox="0 0 20 20"><motion.path d="M2 10l5 5L18 4" fill="none" stroke="currentColor" strokeWidth="2" initial={{pathLength:reduce?1:0}} animate={{pathLength:1}}/></motion.svg>}{state}</>}
  </motion.button>
}

// A cut-paper monogram for each board. All cards share one rotation value.
const marks=[['Stripe','S'],['Twilio','Tw'],['Datadog','D'],['GitLab','G'],['Notion','N'],['Veeva','V'],['Cloudflare','Cf'],['ChargePoint','Cp']];
export function Drum(){
  const box=useRef<HTMLDivElement>(null);
  const reduce=useReducedMotion();
  const rotation=useMotionValue(0);
  const smooth=useSpring(rotation,{stiffness:86,damping:20});
  useEffect(()=>{
    const root=box.current!;
    if(reduce)return;
    const paint=(turn:number)=>{
      Array.from(root.children).forEach((el,i)=>{
        const angle=(i+turn)*Math.PI/4,z=Math.cos(angle),style=(el as HTMLElement).style;
        style.transform='translate(-50%,-50%) translateX('+44*Math.sin(angle)+'cqw) rotateY('+Math.sin(angle)*66+'deg) scale('+(.64+.36*z)+')';
        style.opacity=String(Math.max(0,(z+.12)/1.12));
        style.filter='blur('+Math.max(0,1-z)*2+'px)';
      })
    };
    const update=()=>{const r=root.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)rotation.set(8*((innerHeight-r.top)/(innerHeight+r.height)-.5))};
    update();paint(rotation.get());
    const off=smooth.on("change",paint);
    window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
    return ()=>{off();window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}
  },[reduce,rotation,smooth]);
  return <div className="drum" ref={box} aria-hidden key={String(reduce)}>{marks.map(([name,id])=><div key={name}><b>{id}</b>{name}</div>)}</div>
}

const steps=[
  ['Find a role','Service Desk Analyst','Chennai · Entry level','Check the employer’s listing for location, shifts and eligibility.'],
  ['Check the fit','DNS troubleshooting','Matched in your résumé','“Resolved name lookup failures by correcting DNS settings on Windows clients.”'],
  ['Review gaps','DHCP','No evidence found','If you have fixed an address lease issue, add a specific example. Otherwise leave this skill out.'],
  ['Follow up','Application saved','Next step · Follow up','Record the date you applied and set a reminder to check the status.']
];
export function Journey(){
  const root=useRef<HTMLElement>(null);
  const [index,setIndex]=useState(0);
  const reduce=useReducedMotion();
  const x=useSpring(0),y=useSpring(0);
  const [label,title,meta,body]=steps[index];
  function point(i:number){
    const el=root.current!;
    return el.getBoundingClientRect().top+scrollY+i*(el.offsetHeight-innerHeight)/(steps.length-1)
  }
  function select(i:number){
    setIndex(i);
    if(matchMedia("(min-width:360px) and (min-height:681px)").matches && root.current!.offsetHeight>innerHeight+20 && !reduce)window.scrollTo({top:point(i),behavior:'smooth'})
  }
  useEffect(()=>{
    if(reduce)return;
    let timer=0;
    const scroll=()=>{
      clearTimeout(timer);
      const el=root.current!,range=el.offsetHeight-innerHeight,dist=-el.getBoundingClientRect().top;
      if(!matchMedia("(min-width:360px) and (min-height:681px)").matches||range<20||dist<0||dist>range)return;
      const i=Math.round(dist/range*(steps.length-1));setIndex(i);
      timer=window.setTimeout(()=>{
        if(Math.abs(scrollY-point(i))>2&&!document.querySelector('dialog[open]'))window.scrollTo({top:point(i),behavior:'smooth'})
      },180)
    };
    window.addEventListener('scroll',scroll,{passive:true});scroll();
    return ()=>{clearTimeout(timer);window.removeEventListener('scroll',scroll)}
  },[reduce]);
  return <section ref={root} className="journey" aria-label="Sample application walkthrough">
    <div className="pin">
      <div><span className="slug">02 &nbsp; / &nbsp; A sample application</span>
        <div className="lens"><div className="track" style={{transform:'translateY(calc(var(--row) * -'+index+'))'}}>
          {steps.map(([name],i)=><button key={name} tabIndex={i===index?0:-1} aria-pressed={i===index}
            onClick={()=>select(i)} onKeyDown={e=>{
              const keys=['ArrowDown','ArrowUp','Home','End'];if(!keys.includes(e.key))return;
              e.preventDefault();const next=Math.max(0,Math.min(steps.length-1,[i+1,i-1,0,steps.length-1][keys.indexOf(e.key)]));
              select(next);root.current!.querySelectorAll('button')[next].focus({preventScroll:true})
            }}><small>0{i+1}</small>{name}</button>)}
        </div></div>
      </div>
      <motion.article className="proof-sheet dossier" style={{rotateX:x,rotateY:y,transformPerspective:900}}
        onPointerMove={e=>{
          if(reduce||e.pointerType!=='mouse')return;
          const r=e.currentTarget.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
          const clamp=(n:number)=>Math.min(8,Math.max(-8,n));
          x.set(clamp((.5-v)*16));y.set(clamp((u-.5)*16));
          e.currentTarget.style.setProperty('--light',u*100+'% '+v*100+'%')
        }} onPointerLeave={()=>{x.set(0);y.set(0)}}>
        <AnimatePresence initial={false}>
          <motion.div key={index} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduce?0:.24}}>
            <span className="slug">{label} / 0{index+1}</span><h3>{title}</h3>
            <strong><Check size={15}/> {meta}</strong><p>{body}</p>
          </motion.div>
        </AnimatePresence>
      </motion.article>
    </div>
  </section>
}
