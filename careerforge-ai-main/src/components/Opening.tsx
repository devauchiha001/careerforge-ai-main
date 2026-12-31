import { useLayoutEffect, useRef, useState } from "react";
import { Brand } from "./ui";

const key = "cf-opening-seen";
const reduce = "(prefers-reduced-motion: reduce)";

function eligible() {
  try {
    return (
      !document.hidden &&
      !location.hash &&
      !scrollY &&
      !matchMedia(reduce).matches &&
      !sessionStorage.getItem(key)
    );
  } catch {
    return false;
  }
}

// Use the navigation mark's real bounding box for the shared transition.
// The app renders normally underneath and remains immediately interactive.
export function Opening() {
  const [open, setOpen] = useState(eligible);
  const overlay = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = overlay.current;
    if (!open || !el) return;
    const nav = el.parentElement!.querySelector(".brand-mark");
    if (!nav) {
      setOpen(false);
      return;
    }
    const rect = nav.getBoundingClientRect();
    el.style.setProperty("--dx", rect.left + rect.width / 2 - innerWidth / 2 + "px");
    el.style.setProperty("--dy", rect.top + rect.height / 2 - innerHeight / 2 + "px");
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      setOpen(false);
      return;
    }
    const end = () => setOpen(false);
    const events = ["keydown", "pointerdown", "wheel", "scroll", "resize", "visibilitychange"];
    const media = matchMedia(reduce);
    const timeout = setTimeout(end, 1600);
    for (const type of events) window.addEventListener(type, end, { passive: true, capture: true });
    media.addEventListener("change", end);
    return () => {
      clearTimeout(timeout);
      for (const type of events) window.removeEventListener(type, end, true);
      media.removeEventListener("change", end);
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      ref={overlay}
      className="opening"
      onAnimationEnd={(e) => {
        if (e.animationName === "dock-mark") setOpen(false);
      }}
    >
      <div className="fold-curtain" aria-hidden>
        <i />
        <i />
      </div>
      <div className="fly-mark" aria-hidden>
        <Brand compact />
      </div>
      <button type="button" onClick={() => setOpen(false)}>
        Skip intro
      </button>
    </div>
  );
}
