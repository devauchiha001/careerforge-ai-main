import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { Spinner } from "./ui";

export function ThemeGlyph({ dark }: { dark: boolean }) {
  const Icon = dark ? Sun : Moon;
  return <Icon key={String(dark)} className="theme-icon" size={22} strokeWidth={1.75} aria-hidden />;
}

export function Action({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button className="print-button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [state, set] = useState("Copy saved");
  const timer = useRef<number>(0);
  const attempt = useRef(0);
  useEffect(
    () => () => {
      attempt.current++;
      clearTimeout(timer.current);
    },
    [],
  );
  return (
    <button
      className="btn btn-secondary btn-sm"
      disabled={state === "Copying"}
      aria-live="polite"
      onClick={async () => {
        clearTimeout(timer.current);
        const id = ++attempt.current;
        set("Copying");
        try {
          await navigator.clipboard.writeText(text);
          if (id !== attempt.current) return;
          set("Done");
          timer.current = window.setTimeout(() => set("Copy saved"), 1800);
        } catch {
          if (id === attempt.current) set("Retry copy");
        }
      }}
    >
      {state === "Copying" ? (
        <Spinner label="Copying" size={16} />
      ) : (
        <>
          {state === "Done" && <Check className="copy-tick" size={16} />}
          {state}
        </>
      )}
    </button>
  );
}

// Subscribe only while the section is on screen. Read layout once per frame.
function watchSection(root: HTMLElement, query: string, paint: (rect: DOMRect) => void) {
  const media = matchMedia(query);
  let visible = false,
    frame = 0;
  function request() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint(root.getBoundingClientRect());
      });
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", request);
    window.removeEventListener("resize", request);
  }
  function sync() {
    stop();
    if (!visible || document.hidden || !media.matches) return;
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    request();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(root);
  document.addEventListener("visibilitychange", sync);
  media.addEventListener("change", sync);
  return () => {
    observer.disconnect();
    stop();
    document.removeEventListener("visibilitychange", sync);
    media.removeEventListener("change", sync);
  };
}

const marks = [
  ["Stripe", "S"],
  ["Twilio", "Tw"],
  ["Datadog", "D"],
  ["GitLab", "G"],
  ["Notion", "N"],
  ["Veeva", "V"],
  ["Cloudflare", "Cf"],
  ["ChargePoint", "Cp"],
];
export const Drum = memo(function Drum() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = box.current!;
    const tiles = Array.from(root.children) as HTMLElement[];
    return watchSection(root, "(prefers-reduced-motion: no-preference)", (rect) => {
      const turn = 8 * ((innerHeight - rect.top) / (innerHeight + rect.height) - 0.5);
      tiles.forEach((el, i) => {
        const angle = ((i + turn) * Math.PI) / 4,
          z = Math.cos(angle);
        el.style.opacity = String(Math.max(0, (z + 0.12) / 1.12));
        if (z > -0.12)
          el.style.transform =
            "translate(-50%,-50%) translateX(" +
            44 * Math.sin(angle) +
            "cqw) rotateY(" +
            Math.sin(angle) * 66 +
            "deg) scale(" +
            (0.64 + 0.36 * z) +
            ")";
      });
    });
  }, []);
  return (
    <div className="drum" ref={box} aria-hidden>
      {marks.map(([name, id]) => (
        <div key={name}>
          <b>{id}</b>
          {name}
        </div>
      ))}
    </div>
  );
});

const steps = [
  [
    "Find a role",
    "Service Desk Analyst",
    "Chennai · Entry level",
    "Check the employer’s listing for location, shifts and eligibility.",
  ],
  [
    "Check the fit",
    "DNS troubleshooting",
    "Matched in your résumé",
    "“Resolved name lookup failures by correcting DNS settings on Windows clients.”",
  ],
  [
    "Review gaps",
    "DHCP",
    "No evidence found",
    "If you have fixed an address lease issue, add a specific example. Otherwise leave this skill out.",
  ],
  [
    "Follow up",
    "Application saved",
    "Next step · Follow up",
    "Record the date you applied and set a reminder to check the status.",
  ],
];
const pinned = "(prefers-reduced-motion:no-preference) and (min-width:360px) and (min-height:681px)";
export const Journey = memo(function Journey() {
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [label, title, meta, body] = steps[index];
  function select(i: number) {
    setIndex(i);
    if (!matchMedia(pinned).matches) return;
    const rect = root.current!.getBoundingClientRect();
    // Only an explicit control activation may reposition the sticky walkthrough.
    window.scrollTo({
      top: rect.top + scrollY + (i * (rect.height - innerHeight)) / (steps.length - 1),
      behavior: "instant",
    });
  }
  useEffect(
    () =>
      watchSection(root.current!, pinned, (rect) => {
        const range = rect.height - innerHeight;
        if (range > 0) setIndex(Math.round(Math.max(0, Math.min(1, -rect.top / range)) * (steps.length - 1)));
      }),
    [],
  );
  return (
    <section ref={root} className="journey" aria-label="Sample application walkthrough">
      <div className="pin">
        <div>
          <span className="slug">A sample application</span>
          <div className="lens">
            <div className="track" style={{ transform: "translateY(calc(var(--row) * -" + index + "))" }}>
              {steps.map(([name], i) => (
                <button
                  key={name}
                  tabIndex={i === index ? 0 : -1}
                  aria-pressed={i === index}
                  onClick={() => select(i)}
                  onKeyDown={(e) => {
                    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
                    if (!keys.includes(e.key)) return;
                    e.preventDefault();
                    const next = Math.max(
                      0,
                      Math.min(steps.length - 1, [i + 1, i - 1, 0, steps.length - 1][keys.indexOf(e.key)]),
                    );
                    select(next);
                    root.current!.querySelectorAll("button")[next].focus({ preventScroll: true });
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
        <article className="proof-sheet dossier" aria-live="polite">
          <div key={index}>
            <span className="slug">{label}</span>
            <h3>{title}</h3>
            <strong>{meta}</strong>
            <p>{body}</p>
          </div>
        </article>
      </div>
    </section>
  );
});
