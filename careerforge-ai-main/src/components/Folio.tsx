import { useEffect, useRef, useState } from "react";

// A stack of die-cut sheets. The fixed elevation keeps the sheet order stable.
export default function Folio() {
  const [paused,setPaused] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, phase = 0, turn = 0, target = 0, visible = false, last = 0;
    const outline = Array.from({ length: 80 }, (_, i) => {
      const a = i * Math.PI / 40;
      const round = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), .20);
      return [round(Math.cos(a))*165, round(Math.sin(a))*123];
    });
    function draw() {
      const c = ctx!;
      c.setTransform(canvas.width / 600,0,0,canvas.height / 600,0,0);
      c.clearRect(0,0,600,600);
      const lift = Math.sin(phase) * 7;
      for (let i = 0; i < 32; i++) {
        const t = i / 31, angle = -.85 + t * (1.42 + .38 * Math.sin(phase*.72) + turn);
        const cs = Math.cos(angle), sn = Math.sin(angle);
        const y = 435 - 271*t + lift;
        const path = new Path2D();
        outline.forEach(([u,v],j) => {
          const x = 300 + u*cs - v*sn, z = y + (u*sn + v*cs)*.52;
          if (j) path.lineTo(x,z); else path.moveTo(x,z);
        });
        path.closePath();
        path.moveTo(370,y);
        path.ellipse(300,y,70,36.4,0,0,Math.PI*2);
        const hue = 7 + t*10;
        c.save();
        c.translate(0,4);
        c.fillStyle = 'hsl('+hue+' 87% '+(17+t*21)+'%)';
        c.fill(path,"evenodd");
        c.restore();
        const paint = c.createLinearGradient(110,y-60,480,y+80);
        paint.addColorStop(0,'hsl('+hue+' 98% '+(38+t*34)+'%)');
        paint.addColorStop(.55,'hsl('+hue+' 98% '+(29+t*29)+'%)');
        paint.addColorStop(1,'hsl('+hue+' 98% '+(21+t*26)+'%)');
        c.fillStyle = paint;
        c.fill(path,"evenodd");
        c.strokeStyle = "rgba(255,215,159,.62)";
        c.lineWidth = 1.1;
        c.stroke(path);
      }
    }
    let activeUntil=performance.now()+(innerWidth<760?1300:3200);
    function tick(now: number) {
      if (!visible || reduce.matches || paused) return;
      if(now>activeUntil){frame=0;return}
      if (now-last >= 40) {
        phase += Math.min(50,now-last)*.00085;
        last = now;
        turn += (target-turn)*.11;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function reset() {
      cancelAnimationFrame(frame); frame=0;
      activeUntil=performance.now()+(innerWidth<760?1300:3200);
      const pixels=Math.max(320,Math.min(innerWidth<760?440:850,Math.round(canvas.clientWidth*1.35)));
      canvas.width=canvas.height=pixels;
      draw();
      if (visible && !reduce.matches && !paused) frame = requestAnimationFrame(tick);
    }
    function wake(){
      activeUntil=performance.now()+2400;
      if(!frame&&visible&&!reduce.matches&&!paused) frame=requestAnimationFrame(tick)
    }
    function move(e: PointerEvent) { wake();target = (e.offsetX / canvas.clientWidth - .5)*1.7; }
    function leave() { wake();target = 0; }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; reset(); });
    observer.observe(canvas);
    const resize=new ResizeObserver(reset);
    resize.observe(canvas);
    canvas.addEventListener("pointermove",move);
    canvas.addEventListener("pointerleave",leave);
    reduce.addEventListener("change",reset);
    reset();
    return () => {
      observer.disconnect();resize.disconnect();
      cancelAnimationFrame(frame); frame=0;
      reduce.removeEventListener("change",reset);
      canvas.removeEventListener("pointermove",move);
      canvas.removeEventListener("pointerleave",leave);
    };
  }, [paused]);
  return <><canvas ref={ref} width="1000" height="1000" role="img" aria-label="Twisting stack of orange paper sheets with circular cutouts"/>
    <button className="motion-control" onClick={()=>setPaused(v=>!v)}>{paused?"Play motion":"Pause motion"}</button></>;
}
