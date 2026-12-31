"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { PartyPopper, Radio } from "lucide-react";

/**
 * The hero's badge, headline and intro. From midnight on 1 January (the
 * visitor's own time) through 7 January it alternates with a New Year
 * greeting every few seconds; a page left open at midnight switches on the
 * dot, with a burst of confetti. Add ?preview=newyear to see it any day.
 *
 * Server HTML always has the normal text (it's static and cached); the
 * greeting takes over in the browser.
 */

const ROTATE_MS = 6000;
const LAST_DAY = 7; // greeting shows 1–7 January

function inNewYearWindow(now: Date) {
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "newyear") return true;
  return now.getMonth() === 0 && now.getDate() <= LAST_DAY;
}

// One shared clock: "<in window>:<which text>:<year>", changing only when the view should.
// (Reading the time only here keeps it out of the static, pre-built HTML.)
function snapshot() {
  const now = new Date();
  const on = inNewYearWindow(now);
  return `${on ? 1 : 0}:${on ? Math.floor(now.getTime() / ROTATE_MS) % 2 : 0}:${now.getFullYear()}`;
}
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 500); // fine enough to flip at midnight exactly
  return () => clearInterval(timer);
}

export function HeroText({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) {
  const state = useSyncExternalStore(subscribe, snapshot, () => "0:0:0");
  const [on, phase, year] = state.split(":").map(Number) as [number, number, number];
  const greeting = on === 1 && phase === 0;

  // Confetti when the greeting first appears: at midnight, or on the first visit of the week.
  const celebrated = useRef(false);
  useEffect(() => {
    if (!on || celebrated.current) return;
    celebrated.current = true;
    try {
      if (sessionStorage.getItem("fadm.newyear") === String(year)) return;
      sessionStorage.setItem("fadm.newyear", String(year));
    } catch {
      /* private mode: celebrate anyway */
    }
    fireConfetti();
  }, [on, year]);

  const shown = greeting
    ? {
        badge: `Happy New Year ${year}`,
        title: `Happy New Year ${year}!`,
        subtitle: "Thank you for walking with us. May this new year be filled with faith, deliverance and transformation in Christ.",
      }
    : { badge, title, subtitle };

  return (
    // Keyed by which text is showing, so each change fades in.
    <div key={greeting ? "new-year" : "normal"} className="hero-text-in">
      {shown.badge && (
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary-foreground">
          {greeting ? <PartyPopper className="h-3.5 w-3.5" /> : <Radio className="h-3.5 w-3.5" />} {shown.badge}
        </span>
      )}

      <h1 className="mt-6 font-display text-4xl font-semibold leading-tight text-background sm:text-5xl lg:text-6xl">
        {greeting ? <span className="text-primary">{shown.title}</span> : shown.title}
      </h1>

      {shown.subtitle && (
        <p className="mt-6 max-w-xl text-base leading-relaxed text-background/85 sm:text-lg">{shown.subtitle}</p>
      )}
    </div>
  );
}

/** A short burst of gold and white confetti over the page. Skipped for reduced motion. */
function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.remove();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const colors = ["#E8B523", "#F5D06F", "#B07D12", "#FFFFFF", "#FBF8F1"];
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pieces = Array.from({ length: 160 }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? 0 : w,
      y: h * (0.55 + Math.random() * 0.25),
      vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 8),
      vy: -(9 + Math.random() * 9),
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      color: colors[i % colors.length],
    };
  });

  const start = performance.now();
  const frame = (t: number) => {
    const elapsed = t - start;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.vy += 0.28;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 3800);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (elapsed < 3800) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
