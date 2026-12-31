import { memo, useEffect, useRef, useState } from "react";

// Project a single reusable sheet. The circular cutout is rotation invariant.
function sheetPath(points: number) {
  const path = new Path2D();
  const round = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.2);
  for (let j = 0; j < points; j++) {
    const a = (2 * Math.PI * j) / points;
    const x = round(Math.cos(a)) * 165,
      y = round(Math.sin(a)) * 123;
    if (j) path.lineTo(x, y);
    else path.moveTo(x, y);
  }
  path.closePath();
  path.moveTo(70, 0);
  path.arc(0, 0, 70, 0, Math.PI * 2);
  return path;
}

function Folio() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const control = useRef<(pause: boolean) => void>(() => {});
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let compact = navigator.hardwareConcurrency <= 4 || matchMedia("(pointer:coarse)").matches;
    let sheet = sheetPath(compact ? 48 : 80);
    let visible = false,
      stopped = false,
      frame = 0,
      until = 0,
      last = 0,
      lastTick = 0;
    let turn = 0,
      target = 0,
      phase = 0,
      slowFrames = 0,
      dirty = true;
    const layers = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31,
        hue = 7 + t * 10;
      // Orient the paper grain once at each sheet's resting angle.
      const a = 0.85 - t * 1.42,
        c = Math.cos(a),
        s = Math.sin(a);
      const paint = ctx.createLinearGradient(
        -190 * c + 115 * s,
        -190 * s - 115 * c,
        180 * c - 154 * s,
        180 * s + 154 * c,
      );
      paint.addColorStop(0, `hsl(${hue} 98% ${38 + t * 34}%)`);
      paint.addColorStop(0.55, `hsl(${hue} 98% ${29 + t * 29}%)`);
      paint.addColorStop(1, `hsl(${hue} 98% ${21 + t * 26}%)`);
      return { t, paint, edge: `hsl(${hue} 87% ${17 + t * 21}%)` };
    });
    function draw(c: CanvasRenderingContext2D) {
      const k = canvas.width / 600;
      c.resetTransform();
      c.clearRect(0, 0, canvas.width, canvas.height);
      const twist = 1.42 + 0.38 * Math.sin(phase * 0.72) + turn;
      const lift = Math.sin(phase) * 7;
      c.lineWidth = 1.3;
      c.strokeStyle = "rgba(255,215,159,.62)";
      for (const { t, paint, edge } of layers) {
        const a = -0.85 + t * twist,
          cos = Math.cos(a) * k,
          sin = Math.sin(a) * k,
          y = 435 - 271 * t + lift;
        c.setTransform(cos, sin * 0.52, -sin, cos * 0.52, 300 * k, (y + 4) * k);
        c.fillStyle = edge;
        c.fill(sheet, "evenodd");
        c.setTransform(cos, sin * 0.52, -sin, cos * 0.52, 300 * k, y * k);
        c.fillStyle = paint;
        c.fill(sheet, "evenodd");
        c.stroke(sheet);
      }
    }
    function resize() {
      const pixels = Math.round(
        Math.min(compact ? 480 : 760, canvas.clientWidth * Math.min(devicePixelRatio, 1.5)),
      );
      if (pixels && pixels !== canvas.width) {
        canvas.width = canvas.height = pixels;
        dirty = true;
      }
    }
    const active = () => visible && !document.hidden && !reduce.matches && !stopped;
    function tick(now: number) {
      frame = 0;
      if (!active() || now > until) return;
      if (lastTick && !compact) {
        slowFrames = now - lastTick > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames >= 5) {
          compact = true;
          sheet = sheetPath(48);
          resize();
        }
      }
      lastTick = now;
      const elapsed = now - last;
      const moving = Math.abs(target - turn) > 0.002;
      if (elapsed >= (compact ? 32 : moving ? 15 : 32)) {
        const dt = Math.min(50, elapsed);
        last = now;
        phase += dt * 0.00085;
        turn += (target - turn) * (1 - Math.exp(-dt / 145));
        draw(ctx!);
      }
      frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (!active()) return;
      until = performance.now() + 1600;
      if (!frame) {
        lastTick = 0;
        frame = requestAnimationFrame(tick);
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!visible || document.hidden) return;
      resize();
      if (dirty) {
        draw(ctx!);
        dirty = false;
      }
      wake();
    }
    function move(e: PointerEvent) {
      if (!active() || e.pointerType === "touch") return;
      target = (e.offsetX / canvas.clientWidth - 0.5) * 1.7;
      wake();
    }
    function leave() {
      target = 0;
      wake();
    }
    control.current = (value) => {
      stopped = value;
      sync();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(sync);
    observer.observe(canvas);
    size.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <>
      <canvas
        ref={ref}
        width="600"
        height="600"
        role="img"
        aria-label="Twisting stack of orange paper sheets with circular cutouts"
      />
      <button
        className="motion-control"
        onClick={() => {
          control.current(!paused);
          setPaused(!paused);
        }}
      >
        {paused ? "Play motion" : "Pause motion"}
      </button>
    </>
  );
}
export default memo(Folio);
