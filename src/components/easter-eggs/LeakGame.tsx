'use client'

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DropIcon, TrophyIcon, WarningIcon, WrenchIcon, XIcon } from "@phosphor-icons/react";

// Hidden game: type "righty tighty lefty loosey" in the dashboard tool search and press Enter.
// Loaded on demand (see ToolBrowser), so it isn't part of the normal page download.
// Click each drip before it hits the floor. Fix GOAL drips to win; let MAX_MISSES through and it floods.
// Nothing is sent anywhere. The only thing saved is your best time, in this browser.

const GOAL = 25;
const MAX_MISSES = 5;
const DRIP_START_Y = 92; // px, bottom edge of the pipe
const BEST_TIME_KEY = "vmts-toolbox-leak-best";

type Phase = "intro" | "playing" | "won" | "lost";
interface Drip {
  id: number;
  x: number; // 0..1 across the screen
  y: number; // px from the top
  speed: number; // px per second
}
interface Effect {
  id: number;
  kind: "fix" | "splash";
  x: number;
  y: number;
  at: number; // game time (ms) it was created
}
interface GameState {
  drips: Drip[];
  effects: Effect[];
  fixed: number;
  misses: number;
  elapsed: number;
  sinceSpawn: number;
  nextId: number;
  done: boolean;
}
type View = Pick<GameState, "drips" | "effects" | "fixed" | "misses" | "elapsed">;

const newGame = (): GameState => ({
  drips: [],
  effects: [],
  fixed: 0,
  misses: 0,
  elapsed: 0,
  sinceSpawn: 600, // first drip shows up quickly
  nextId: 1,
  done: false,
});
const snapshot = (game: GameState): View => ({
  drips: [...game.drips],
  effects: [...game.effects],
  fixed: game.fixed,
  misses: game.misses,
  elapsed: game.elapsed,
});
const puddleHeight = (misses: number) => 14 + misses * 34;
const formatTime = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function readBestTime(): number | null {
  try {
    const value = Number(window.localStorage.getItem(BEST_TIME_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

export default function LeakGame({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [view, setView] = useState<View>(() => snapshot(newGame()));
  const [bestTime, setBestTime] = useState<number | null>(readBestTime);
  const [result, setResult] = useState<{ time: number; newBest: boolean } | null>(null);
  const gameRef = useRef<GameState>(newGame());
  const wrenchRef = useRef<HTMLDivElement>(null);
  const primaryButtonRef = useRef<HTMLButtonElement>(null);

  // Lock page scroll, close on Escape, and put focus back where it was when the game closes.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  // Focus the main button on each card (start / try again).
  useEffect(() => {
    if (phase !== "playing") primaryButtonRef.current?.focus();
  }, [phase]);

  // Game loop
  useEffect(() => {
    if (phase !== "playing") return;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const game = gameRef.current;
      if (game.done) return;
      const dt = Math.min(now - last, 50); // a hidden tab shouldn't dump a pile of drips at once
      last = now;
      game.elapsed += dt;

      // Drips come faster and fall faster as you fix more.
      const progress = game.fixed / GOAL;
      game.sinceSpawn += dt;
      if (game.sinceSpawn >= 1100 - progress * 650) {
        game.sinceSpawn = 0;
        game.drips.push({
          id: game.nextId++,
          x: 0.06 + Math.random() * 0.88,
          y: DRIP_START_Y,
          speed: 150 + progress * 230 + Math.random() * 40,
        });
      }

      const floor = window.innerHeight - puddleHeight(game.misses);
      game.drips = game.drips.filter((drip) => {
        drip.y += (drip.speed * dt) / 1000;
        if (drip.y < floor) return true;
        game.misses += 1;
        game.effects.push({ id: game.nextId++, kind: "splash", x: drip.x, y: floor, at: game.elapsed });
        return false;
      });
      game.effects = game.effects.filter((effect) => game.elapsed - effect.at < 500);

      if (game.misses >= MAX_MISSES) {
        game.done = true;
        setView(snapshot(game));
        setPhase("lost");
        return;
      }
      setView(snapshot(game));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const start = () => {
    gameRef.current = newGame();
    setView(snapshot(gameRef.current));
    setResult(null);
    setPhase("playing");
  };

  const fixDrip = (drip: Drip) => {
    const game = gameRef.current;
    if (game.done) return;
    game.drips = game.drips.filter((d) => d.id !== drip.id);
    game.fixed += 1;
    game.effects.push({ id: game.nextId++, kind: "fix", x: drip.x, y: drip.y, at: game.elapsed });

    if (game.fixed >= GOAL) {
      game.done = true;
      const newBest = bestTime === null || game.elapsed < bestTime;
      if (newBest) {
        setBestTime(game.elapsed);
        try {
          window.localStorage.setItem(BEST_TIME_KEY, String(Math.round(game.elapsed)));
        } catch {
          // Private browsing, storage full, etc. The best time just won't stick.
        }
      }
      setResult({ time: game.elapsed, newBest });
      setPhase("won");
    }
    setView(snapshot(game));
  };

  // Wrench follows the mouse while playing (touch screens just tap).
  const moveWrench = (event: React.PointerEvent) => {
    const wrench = wrenchRef.current;
    if (!wrench) return;
    const show = event.pointerType === "mouse";
    wrench.style.opacity = show ? "1" : "0";
    wrench.style.left = `${event.clientX}px`;
    wrench.style.top = `${event.clientY}px`;
  };
  const swingWrench = (swing: boolean) => {
    if (wrenchRef.current) wrenchRef.current.style.rotate = swing ? "-35deg" : "0deg";
  };

  const playing = phase === "playing";
  const puddle = puddleHeight(view.misses);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leak-game-title"
      onPointerMove={moveWrench}
      onPointerDown={() => swingWrench(true)}
      onPointerUp={() => swingWrench(false)}
      className={`fixed inset-0 z-50 select-none overflow-hidden bg-vmts-background ${playing ? "cursor-none" : ""}`}
      style={{ touchAction: "manipulation" }}
    >
      {/* Scoreboard */}
      <div className="relative z-10 flex h-14 items-center gap-3 border-b border-vmts-border bg-white px-4 sm:gap-6 sm:px-6">
        <h2 id="leak-game-title" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[15px] font-semibold text-vmts-primary">
          <WrenchIcon size={20} aria-hidden className="text-vmts-accent" />
          Fix the leak
        </h2>
        <dl className="flex items-center gap-3 text-sm sm:gap-6">
          <div className="flex gap-1.5">
            <dt className="text-vmts-text-muted">Fixed</dt>
            <dd className="font-semibold tabular-nums text-vmts-text">
              {view.fixed}/{GOAL}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="text-vmts-text-muted">Puddle</dt>
            <dd className="flex gap-0.5" aria-label={`${view.misses} of ${MAX_MISSES}`}>
              {Array.from({ length: MAX_MISSES }, (_, i) => (
                <DropIcon
                  key={i}
                  size={14}
                  weight={i < view.misses ? "fill" : "regular"}
                  aria-hidden
                  className={i < view.misses ? "text-vmts-accent" : "text-vmts-border"}
                />
              ))}
            </dd>
          </div>
          <div className="hidden gap-1.5 sm:flex">
            <dt className="text-vmts-text-muted">Time</dt>
            <dd className="font-semibold tabular-nums text-vmts-text">{formatTime(view.elapsed)}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close game"
          className="ml-auto flex size-9 cursor-pointer items-center justify-center rounded-lg text-vmts-text-muted hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent"
        >
          <XIcon size={18} aria-hidden />
        </button>
      </div>

      {/* The pipe */}
      <div aria-hidden className="absolute inset-x-0 top-[72px] h-5 bg-gradient-to-b from-zinc-300 via-zinc-200 to-zinc-400 shadow-sm">
        {[12, 37, 62, 87].map((left) => (
          <span
            key={left}
            className="absolute -top-1 h-7 w-5 rounded-sm bg-gradient-to-b from-zinc-400 via-zinc-300 to-zinc-500"
            style={{ left: `${left}%` }}
          />
        ))}
      </div>

      {/* Drips */}
      {view.drips.map((drip) => (
        <button
          key={drip.id}
          type="button"
          tabIndex={-1}
          aria-label="Drip"
          onPointerDown={(event) => {
            event.stopPropagation();
            swingWrench(true);
            fixDrip(drip);
          }}
          className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-none items-center justify-center"
          style={{ left: `${drip.x * 100}%`, top: drip.y }}
        >
          <span className="vmts-drop block size-3.5 bg-vmts-accent shadow-[inset_-2px_-2px_0_rgb(0_0_0_/_0.12)]" />
        </button>
      ))}

      {/* Fix sparks and floor splashes */}
      {view.effects.map((effect) =>
        effect.kind === "fix" ? (
          <span
            key={effect.id}
            aria-hidden
            className="vmts-pop pointer-events-none absolute text-xs font-bold text-emerald-600"
            style={{ left: `${effect.x * 100}%`, top: effect.y }}
          >
            Fixed!
          </span>
        ) : (
          <span
            key={effect.id}
            aria-hidden
            className="vmts-splash pointer-events-none absolute h-2 w-10 rounded-full bg-vmts-accent/60"
            style={{ left: `${effect.x * 100}%`, top: effect.y - 6 }}
          />
        )
      )}

      {/* Puddle */}
      <div
        aria-hidden
        className="vmts-puddle absolute inset-x-0 bottom-0 bg-gradient-to-b from-vmts-accent/45 to-vmts-accent/70"
        style={{ height: puddle, borderTopLeftRadius: "50% 12px", borderTopRightRadius: "50% 12px" }}
      />

      {/* Wrench cursor */}
      <div
        ref={wrenchRef}
        aria-hidden
        className={`pointer-events-none fixed z-20 -translate-x-1/4 -translate-y-1/4 text-vmts-primary transition-[rotate] duration-75 ${
          playing ? "" : "hidden"
        }`}
        style={{ opacity: 0 }}
      >
        <WrenchIcon size={30} weight="fill" />
      </div>

      {/* Start / win / lose cards */}
      {!playing && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-vmts-primary/20 px-4 pt-14">
          <div className="w-full max-w-sm rounded-2xl border border-vmts-border bg-white p-6 text-center shadow-xl">
            {phase === "intro" && (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-vmts-accent/10 text-vmts-accent">
                  <DropIcon size={26} weight="fill" aria-hidden />
                </span>
                <p className="mt-4 text-lg font-semibold text-vmts-primary">That pipe&apos;s been dripping all morning</p>
                <p className="mt-2 text-sm text-vmts-text-muted">
                  {`Click each drip before it hits the floor. Fix ${GOAL} to finish the job. Let ${MAX_MISSES} through and it's a flood.`}
                </p>
                {bestTime !== null && (
                  <p className="mt-3 text-sm font-medium text-vmts-text">Your best: {formatTime(bestTime)}</p>
                )}
              </>
            )}
            {phase === "won" && result && (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <TrophyIcon size={26} weight="fill" aria-hidden />
                </span>
                <p role="status" className="mt-4 text-lg font-semibold text-vmts-primary">
                  Leak fixed in {formatTime(result.time)}
                </p>
                <p className="mt-2 text-sm text-vmts-text-muted">
                  {result.newBest ? "New personal best! " : `Your best is ${formatTime(bestTime ?? result.time)}. `}
                  Licensed plumber, effective immediately.
                </p>
              </>
            )}
            {phase === "lost" && (
              <>
                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <WarningIcon size={26} weight="fill" aria-hidden />
                </span>
                <p role="status" className="mt-4 text-lg font-semibold text-vmts-primary">
                  Flooded!
                </p>
                <p className="mt-2 text-sm text-vmts-text-muted">
                  You fixed {view.fixed} of {GOAL} before the puddle took over. Grab a mop and try again?
                </p>
              </>
            )}

            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                ref={primaryButtonRef}
                type="button"
                onClick={start}
                className="h-10 w-full cursor-pointer sm:flex-1 rounded-lg bg-vmts-accent px-4 text-sm font-semibold text-white hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
              >
                {phase === "intro" ? "Grab the wrench" : phase === "won" ? "Play again" : "Try again"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-full cursor-pointer sm:flex-1 rounded-lg border border-vmts-border bg-white px-4 text-sm font-semibold text-vmts-primary hover:bg-vmts-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vmts-accent focus-visible:ring-offset-2"
              >
                Back to work
              </button>
            </div>
            <p className="mt-3 text-xs text-vmts-text-muted">Press Esc anytime to leave.</p>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
