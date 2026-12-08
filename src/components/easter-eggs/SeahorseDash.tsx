'use client'

import { useEffect, useRef } from "react";
import Image from "next/image";

// Easter egg: 5 quick clicks on the logo / "Toolbox" in the top bar.
// A seahorse slips out from behind the logo's seahorse and swims off to the right in one smooth motion,
// with a gentle bob and a light trail of bubbles. It plays inside the bar only, behind its content
// (so it starts hidden behind the logo), and can't be clicked.
//
// Motion is driven frame by frame so the bubbles are released exactly where the seahorse is.

export interface DashStart {
  x: number; // the logo's seahorse, px from the bar's left edge
  y: number; // ... and from its top edge
  barWidth: number;
}

const RAMP_MS = 750; // eases up to cruising speed over this long
const MIN_MS = 1400; // total swim time on narrow screens...
const MAX_MS = 2300; // ...and on wide ones
const BUBBLE_EVERY_PX = 34; // a bubble every this much travel (same look at any frame rate)
const GROW_PX = 60; // grows from the logo seahorse's size to full size over this distance

const random = (min: number, max: number) => min + Math.random() * (max - min);
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function addBubble(layer: HTMLElement, x: number, y: number) {
  const size = random(2.5, 6.5);
  const dx = random(-14, -4); // drifts back as the seahorse moves on
  const dy = random(-18, -10);
  const wobble = random(-4, 4);
  const bubble = document.createElement("span");
  bubble.className = "vmts-bubble";
  Object.assign(bubble.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  layer.appendChild(bubble);
  const at = (fx: number, fy: number, scale: number) =>
    `translate(-50%, -50%) translate(${fx}px, ${fy}px) scale(${scale})`;
  bubble
    .animate(
      [
        { opacity: 0, transform: at(0, 0, 0.4) },
        { opacity: 0.95, transform: at(dx * 0.2, dy * 0.2, 0.9), offset: 0.18 },
        { transform: at(dx * 0.6 + wobble, dy * 0.6, 1), offset: 0.6 },
        { opacity: 0.85, transform: at(dx, dy, 1), offset: 0.88 },
        { opacity: 0, transform: at(dx, dy, 1.35) }, // soft pop
      ],
      { duration: random(800, 1200), easing: "cubic-bezier(0.25, 0.6, 0.35, 1)", fill: "both" }
    )
    .addEventListener("finish", () => bubble.remove());
}

export default function SeahorseDash({ start, onDone }: { start: DashStart; onDone: () => void }) {
  const bubblesRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bubbles = bubblesRef.current;
    const body = bodyRef.current;
    if (!bubbles || !body) return;

    let frame = 0;
    let doneTimer = 0;
    const finishAfter = (ms: number) => {
      doneTimer = window.setTimeout(onDone, ms);
    };

    // Turned-off motion: the seahorse just fades in beside the logo and out again.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      body.style.transform = `translate(${start.x + 28}px, ${start.y}px) translate(-50%, -50%)`;
      body.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], {
        duration: 1600,
        fill: "both",
      });
      finishAfter(1650);
      return () => window.clearTimeout(doneTimer);
    }

    const fromX = start.x;
    const restY = start.y;
    const distance = start.barWidth + 50 - fromX;
    const total = Math.min(Math.max(distance * 1.75, MIN_MS), MAX_MS);
    // Speed eases in (a half cosine) for RAMP_MS, then holds. Cruise speed is chosen to cover the distance in `total`.
    const cruise = distance / (total - RAMP_MS / 2); // px per ms
    const travelled = (t: number) =>
      t < RAMP_MS
        ? (cruise / 2) * (t - (RAMP_MS / Math.PI) * Math.sin((Math.PI * t) / RAMP_MS))
        : (cruise * RAMP_MS) / 2 + cruise * (t - RAMP_MS);
    const speedAt = (t: number) => (t < RAMP_MS ? (1 - Math.cos((Math.PI * t) / RAMP_MS)) / 2 : 1); // 0..1

    const t0 = performance.now();
    let nextBubbleX = fromX + 30; // first bubbles once it's clear of the logo

    const tick = (now: number) => {
      const t = now - t0;
      const x = fromX + travelled(t);
      const speed = speedAt(t);
      const grow = easeOutCubic(Math.min(1, (x - fromX) / GROW_PX));
      const scale = 0.66 + 0.34 * grow;
      const bob = Math.sin(t / 150) * 2.2 * (0.4 + 0.6 * grow);
      const lean = 7 * speed + Math.sin(t / 150 + 0.8) * 3; // leans into the swim, rocks with the bob
      const y = restY + bob;

      body.style.opacity = String(Math.min(1, t / 160));
      body.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${lean}deg) scale(${scale})`;

      for (let i = 0; i < 4 && x >= nextBubbleX; i++) {
        addBubble(bubbles, nextBubbleX - 10 + random(-3, 3), y - 6 + random(-3, 6));
        nextBubbleX += BUBBLE_EVERY_PX * random(0.7, 1.3);
      }

      if (x > start.barWidth + 40) {
        finishAfter(1250); // let the last bubbles pop
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(doneTimer);
    };
  }, [start, onDone]);

  return (
    <>
      <div ref={bubblesRef} className="absolute inset-0" />
      <div ref={bodyRef} className="absolute left-0 top-0 opacity-0 will-change-transform">
        {/* Mirrored so it faces the way it swims */}
        <Image
          src="/brand/vmts-seahorse-white.png"
          alt=""
          width={699}
          height={1548}
          className="h-9 w-auto max-w-none -scale-x-100 drop-shadow-[0_0_4px_rgb(0_157_224_/_0.45)]"
          loading="eager"
        />
      </div>
    </>
  );
}
