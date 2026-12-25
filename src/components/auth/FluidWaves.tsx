"use client";
import { useEffect, useRef } from "react";
import styles from "./auth.module.css";

/**
 * Fluid SVG waves for the staff login. Every layer is one filled region whose edge is a cubic Bézier with four
 * control values. On entry the values sweep in from off-screen one after another (left leads right), which gives the
 * diagonal folds; afterwards they keep drifting gently. Paths are written straight to the DOM, so React never re-renders.
 */
type Edge = [number, number, number, number];
type Layer = { rest: Edge; colors: [string, string]; delay: number; amp: number };

// Edges in % of the hero height, painted back to front.
const RIBBONS: Layer[] = [
  { rest: [-30, -30, -30, -30], colors: ["#B91C1C", "#7F1D1D"], delay: 0, amp: 0 }, // first red sweep
  { rest: [-25, -25, -25, -25], colors: ["#16070A", "#1F0A0E"], delay: 0.09, amp: 0 }, // dark ground
  { rest: [40, 51, 16, -20], colors: ["#3B0A10", "#5B0F16"], delay: 0.17, amp: 2.2 },
  { rest: [42, 58, 22, 2], colors: ["#7F1D1D", "#991B1B"], delay: 0.24, amp: 2.4 },
  { rest: [44, 65, 29, 20], colors: ["#B91C1C", "#EF2B2B"], delay: 0.31, amp: 2.6 },
  { rest: [48, 71, 42, 33], colors: ["#DC2626", "#FF7A5C"], delay: 0.38, amp: 2.8 },
  { rest: [51, 76, 52, 47], colors: ["#A8ADB6", "#F1F3F6"], delay: 0.45, amp: 2.8 }, // silver, from the logo
  { rest: [54, 84, 57, 60], colors: ["#16070A", "#260C11"], delay: 0.53, amp: 2.4 },
];
// The white form panel and two bands that rise just ahead of it, then tuck in underneath.
const PANEL: Layer[] = [
  { rest: [0, 0, 0, 0], colors: ["#DC2626", "#FF7A5C"], delay: 0.3, amp: 1 },
  { rest: [0, 0, 0, 0], colors: ["#C4C8D0", "#F1F3F6"], delay: 0.37, amp: 1 },
  { rest: [0, 0, 0, 0], colors: ["#FFFFFF", "#FFFFFF"], delay: 0.44, amp: 1 },
];
const SWEEP = 1.05, WIDE = 900;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2; };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** startAt = seconds before the sweep begins (read every frame so the intro can be skipped). */
export function FluidWaves({ startAt, playing }: { startAt: React.RefObject<number>; playing: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current; if (!el || !playing) return;
    const paths = [...el.querySelectorAll("path")], grads = [...el.querySelectorAll("linearGradient")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = { w: 1, h: 1, hero: 1 };
    const measure = () => { const r = el.getBoundingClientRect(); box.w = r.width; box.h = r.height;
      box.hero = r.width >= WIDE ? r.height * 0.72 : (document.getElementById("auth-hero")?.offsetHeight || r.height * 0.44); if (still) draw(1e3); };
    let raf = 0; const t0 = performance.now();

    function draw(t: number) {
      const { w, h, hero } = box, wide = w >= WIDE, s = t - (startAt.current ?? 0), drift = still ? 0 : t;
      const at = (l: Layer, k: number, i: number, from: number, to: number, lag: number) =>
        mix(from, to, ease((s - l.delay - lag) / SWEEP)) + l.amp * Math.sin(drift * (0.42 + k * 0.025) + i * 1.25 + k * 0.55);
      RIBBONS.forEach((l, k) => {
        const rh = wide ? hero : hero * (hero < 300 ? 0.76 : 0.88), u = rh / 100, off = (h / rh) * 100; // keep the ribbon clear of the heading
        // Wide screens: the ribbon narrows to the left part only as the panel covers the rest
        const x = wide ? w * mix(1, 0.68, ease((s - 0.75) / 0.9)) : w;
        const y = l.rest.map((r, i) => at(l, k, i, off * (1.12 + i * 0.28), r, i * 0.07) * u);
        paths[k].setAttribute("d", `M0 ${y[0]}C${x * 0.33} ${y[1]} ${x * 0.66} ${y[2]} ${x} ${y[3]}L${w + 2} ${y[3]}V${h + 2}H0Z`);
      });
      PANEL.forEach((l, j) => {
        const k = j + RIBBONS.length, lags = [0.1, 0, 0.03, 0.14]; // the middle leads: the panel arrives as an arch
        const v = (wide ? [58, 50, 65, 55] : [106, 109, 95, 95]).map((r, i) => at(l, 3, i, wide ? 118 : (h / hero) * 118, r, lags[i]));
        if (wide) { const u = w / 100; paths[k].setAttribute("d", `M${v[0] * u} -2C${v[1] * u} ${h * 0.33} ${v[2] * u} ${h * 0.66} ${v[3] * u} ${h + 2}H${w + 2}V-2Z`); }
        else { const u = hero / 100; paths[k].setAttribute("d", `M0 ${v[0] * u}C${w * 0.33} ${v[1] * u} ${w * 0.66} ${v[2] * u} ${w} ${v[3] * u}V${h + 2}H0Z`); }
      });
      grads.forEach((g, k) => g.setAttribute("gradientTransform", `translate(${(still ? 0 : 0.16 * Math.sin(t * 0.35 + k)).toFixed(4)} 0)`));
    }
    const loop = () => { draw((performance.now() - t0) / 1000); raf = requestAnimationFrame(loop); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el);
    if (!still) loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [playing, startAt]);

  return (
    <svg ref={svg} className={styles.waves} aria-hidden="true" focusable="false">
      <defs>{[...RIBBONS, ...PANEL].map((l, k) => <linearGradient key={k} id={`aw${k}`} x1="0" y1="0" x2="1" y2="0.25"><stop offset="0.1" stopColor={l.colors[0]} /><stop offset="0.9" stopColor={l.colors[1]} /></linearGradient>)}</defs>
      {[...RIBBONS, ...PANEL].map((_, k) => <path key={k} fill={`url(#aw${k})`} />)}
    </svg>
  );
}

/** After a successful sign-in two waves close over the page while the dashboard loads. */
export function ExitWave({ onCovered }: { onCovered: () => void }) {
  const svg = useRef<SVGSVGElement>(null); const cb = useRef(onCovered); cb.current = onCovered;
  useEffect(() => {
    const el = svg.current!; const [a, b] = [...el.querySelectorAll("path")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { cb.current(); return; }
    let raf = 0, sent = false; const t0 = performance.now();
    const edge = (t: number) => [0.08, 0, 0.05, 0.16].map((lag) => mix(125, -30, ease((t - lag) / 0.62)));
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      [edge(t), edge(t - 0.12)].forEach((y, k) => (k ? b : a).setAttribute("d", `M0 ${y[0]}C33 ${y[1]} 66 ${y[2]} 100 ${y[3]}V102H0Z`));
      if (t > 0.85 && !sent) { sent = true; cb.current(); }
      if (t < 1.2) raf = requestAnimationFrame(loop);
    };
    loop();
    const safety = setTimeout(() => { if (!sent) { sent = true; cb.current(); } }, 1500); // e.g. tab in the background
    return () => { cancelAnimationFrame(raf); clearTimeout(safety); };
  }, []);
  return <svg ref={svg} className={styles.exit} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill="#DC2626" /><path fill="#16070A" /></svg>;
}
