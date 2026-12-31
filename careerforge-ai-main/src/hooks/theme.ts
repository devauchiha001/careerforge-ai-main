import {flushSync} from "react-dom";
import { remembersTheme } from "../lib/storage";
import { useCallback, useEffect, useState } from "react";


// ---------- Theme ----------

export type Theme = "light" | "dark";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#171b19" : "#f7f5ed");
    try {
      if (remembersTheme()) localStorage.setItem("cf-theme", theme);
    } catch {
      /* storage may be unavailable in private mode */
    }
  }, [theme]);

  const toggle = useCallback((e?:React.MouseEvent<HTMLButtonElement>) => {
    const root=document.documentElement;
    const change=()=>flushSync(()=>setTheme(t=>t==="dark"?"light":"dark"));
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    const b=e?.currentTarget?.getBoundingClientRect();
    const x=b?b.x+b.width/2:innerWidth/2,y=b?b.y+b.height/2:innerHeight/2;
    const r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const vt=document.startViewTransition(change);
    vt.ready.then(()=>root.animate({clipPath:[0,r].map(v=>"circle("+v+"px at "+x+"px "+y+"px)")},
      {duration:285,easing:"cubic-bezier(.22,.7,.25,1)",pseudoElement:"::view-transition-new(root)"})).catch(()=>{});
  }, []);
  return { theme, toggle };
}
