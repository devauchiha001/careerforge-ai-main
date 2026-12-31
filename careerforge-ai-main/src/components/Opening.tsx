import { useLayoutEffect, useRef, useState } from "react";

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
    const nav = el.parentElement!.querySelector<HTMLElement>("nav .brand-mark");
    if (!nav || !nav.animate) {
      setOpen(false);
      return;
    }
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      setOpen(false);
      return;
    }
    // Move the real mark. Both endpoints use the same transform functions
    // so scaling cannot displace the translation during interpolation.
    const rect = nav.getBoundingClientRect();
    const x = el.clientWidth / 2 - rect.left - rect.width / 2;
    const y = el.clientHeight / 2 - rect.top - rect.height / 2;
    const pose = (distance: number, scale: number) =>
      `translate3d(${x * distance}px,${y * distance}px,0) scale(${scale})`;
    const flight = nav.animate(
      [
        { transform: pose(1, 2.45), opacity: 0, offset: 0, easing: "ease-out" },
        { transform: pose(1, 3.1), opacity: 1, offset: 0.19 },
        { transform: pose(1, 3.2), offset: 0.44, easing: "cubic-bezier(.65,0,.18,1)" },
        { transform: pose(0, 1), offset: 1 },
      ],
      { duration: 1320, fill: "both" },
    );

    const end = () => setOpen(false);
    // Let the skip button receive the whole tap before removing its DOM node.
    const interrupt = (event: Event) => {
      if (
        event.type === "pointerdown" &&
        event.target instanceof Element &&
        event.target.closest(".opening button")
      )
        return;
      end();
    };
    flight.onfinish = end;
    const events = ["keydown", "pointerdown", "wheel", "scroll", "resize", "visibilitychange"];
    const media = matchMedia(reduce);
    const timeout = setTimeout(end, 1600);
    for (const type of events) window.addEventListener(type, interrupt, { passive: true, capture: true });
    media.addEventListener("change", end);
    return () => {
      flight.onfinish = null;
      flight.cancel();
      clearTimeout(timeout);
      for (const type of events) window.removeEventListener(type, interrupt, true);
      media.removeEventListener("change", end);
    };
  }, [open]);
  if (!open) return null;
  return (
    <div ref={overlay} className="opening">
      <div className="fold-curtain" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <button type="button" onClick={() => setOpen(false)}>
        Skip intro
      </button>
    </div>
  );
}
