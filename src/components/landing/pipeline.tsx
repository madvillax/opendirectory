import { Check, FolderGit2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LogoMark } from "../logo";

/**
 * The landing-page hero: repos found on GitHub roll into an AI review, and
 * the ones that pass become apps on opendirectory.
 *
 * GitHub avatars are circles; opendirectory app icons are squircles. An item
 * changes shape the moment it passes review, which is the whole story told
 * in one transition.
 *
 * Driven by a single clock (`tick`): item `i` is in the review gate when
 * tick === i, waits in the queue before that, and is listed (or dropped)
 * after. Every position is derived from that number, so the DOM nodes stay
 * the same and CSS transitions do the moving.
 */

export interface PipelineApp {
  slug: string;
  name: string;
  iconOwner: string;
  repo: string;
  score: number | null;
}

const CHECKS = ["Open-source licence", "Made for people", "Maintained", "Installable", "Safe to run"];

// Candidates that do not make it, each failing one named check.
const REJECTS = [
  { label: "a UI component kit", reason: "A library, not an app", failsAt: 1 },
  { label: "last commit in 2019", reason: "No longer maintained", failsAt: 2 },
  { label: "source-available", reason: "Licence isn't open source", failsAt: 0 },
  { label: "no release to install", reason: "Nothing to install", failsAt: 3 },
];

const STEP_MS = 2200;
const GRID = 9;
/** Start part-way through, so the first paint already has a full directory. */
const START_TICK = 12;

type Item =
  | { kind: "app"; seq: number; app: PipelineApp; pass: number }
  | { kind: "reject"; seq: number; reject: (typeof REJECTS)[number] };

/** Every fourth candidate is rejected. */
function itemAt(seq: number, apps: PipelineApp[]): Item {
  const block = Math.floor(seq / 4);
  const pos = seq % 4;
  if (pos === 3) return { kind: "reject", seq, reject: REJECTS[block % REJECTS.length] };
  const pass = block * 3 + pos;
  return { kind: "app", seq, app: apps[pass % apps.length], pass };
}

const passesBefore = (tick: number) => Math.floor(tick / 4) * 3 + Math.min(tick % 4, 3);

// ── Layout ───────────────────────────────────────────────────────────────────
// Positions are in container units (cqw/cqh) of the stage, so one set of
// numbers works at any width. Narrow screens stack the three zones.

type Pt = { x: number; y: number };
interface Layout {
  queue: Pt[];
  gate: Pt;
  drop: Pt;
  grid: (slot: number) => Pt;
}

const WIDE: Layout = {
  queue: [
    { x: 6, y: 36 },
    { x: 6, y: 56 },
    { x: 6, y: 76 },
  ],
  gate: { x: 40.5, y: 52 },
  drop: { x: 40.5, y: 118 },
  grid: (s) => ({ x: 77 + (s % 3) * 8.5, y: 40 + Math.floor(s / 3) * 19 }),
};

const NARROW: Layout = {
  queue: [
    { x: 74, y: 10 },
    { x: 50, y: 10 },
    { x: 26, y: 10 },
  ],
  gate: { x: 17, y: 42 },
  drop: { x: 17, y: 56 },
  grid: (s) => ({ x: 28 + (s % 3) * 22, y: 76 + Math.floor(s / 3) * 8 }),
};

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

/** Advances once per step while the stage is on screen and motion is allowed. */
function useTick(stage: React.RefObject<HTMLElement | null>) {
  const [tick, setTick] = useState(START_TICK);
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      const run = visible && document.visibilityState === "visible";
      if (run && !timer) timer = setInterval(() => setTick((t) => t + 1), STEP_MS);
      if (!run && timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      if (timer) clearInterval(timer);
    };
  }, [stage]);
  return tick;
}

// ── Pieces ───────────────────────────────────────────────────────────────────

function GitHubMark({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

type Phase = "queue" | "gate" | "listed" | "dropped" | "evicted";

function Token({ item, phase, at, slot, narrow }: { item: Item; phase: Phase; at: Pt; slot: number; narrow: boolean }) {
  const listed = phase === "listed" || phase === "evicted";
  const scale = phase === "gate" ? 1.18 : phase === "queue" ? 0.86 : phase === "evicted" ? 0.6 : 1;
  const style: CSSProperties = {
    transform: `translate(calc(${at.x}cqw - 50%), calc(${at.y}cqh - 50%)) scale(${scale})`,
    opacity: phase === "dropped" || phase === "evicted" ? 0 : 1,
    zIndex: phase === "gate" ? 3 : listed ? 1 : 2,
  };
  const label = item.kind === "app" ? item.app.repo : item.reject.label;

  return (
    <div className="od-token" data-phase={phase} data-slot={slot} style={style}>
      {item.kind === "app" ? (
        <img
          src={`https://github.com/${item.app.iconOwner}.png?size=112`}
          alt=""
          width={48}
          height={48}
          decoding="async"
          className="od-token-face bg-white object-cover"
          data-shape={listed ? "squircle" : "circle"}
        />
      ) : (
        <span className="od-token-face od-token-reject flex items-center justify-center bg-surface text-faint" data-shape="circle">
          <FolderGit2 size={20} strokeWidth={1.6} aria-hidden="true" />
        </span>
      )}
      {!narrow && (
        <span
          className={`od-token-label ${item.kind === "app" ? "font-mono text-[0.78rem]" : "text-[0.85rem]"}`}
          style={{ opacity: phase === "queue" ? 1 : 0 }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

/** The review panel's check list for whichever candidate is in the gate. */
function Review({ item }: { item: Item | undefined }) {
  if (!item) return null;
  const failsAt = item.kind === "reject" ? item.reject.failsAt : CHECKS.length;
  return (
    // Keyed by candidate, so the staggered ticks restart for each one.
    <div key={item.seq} className="od-review">
      <ul className="space-y-[0.55em]">
        {CHECKS.map((check, k) => {
          const state = k < failsAt ? "pass" : k === failsAt ? "fail" : "skip";
          return (
            <li key={check} className="od-check flex items-center gap-2.5" data-state={state} style={{ "--k": k } as CSSProperties}>
              <span className="od-check-dot flex size-[18px] shrink-0 items-center justify-center rounded-full">
                {state === "pass" && <Check size={11} strokeWidth={3} aria-hidden="true" />}
                {state === "fail" && <X size={11} strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className="truncate">{check}</span>
            </li>
          );
        })}
      </ul>
      <p className="od-verdict mt-4 truncate" data-state={item.kind === "app" ? "pass" : "fail"} style={{ "--k": Math.min(failsAt, 4) + 1 } as CSSProperties}>
        {item.kind === "app"
          ? `Listed${item.app.score != null ? ` with health ${item.app.score}` : ""}`
          : item.reject.reason}
      </p>
    </div>
  );
}

export function Pipeline({ apps, appCount }: { apps: PipelineApp[]; appCount: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const tick = useTick(stage);
  const narrow = useNarrow();
  const L = narrow ? NARROW : WIDE;

  if (apps.length === 0) return null;

  const listedCount = passesBefore(tick); // apps that have passed and are listed
  const tokens: { item: Item; phase: Phase; at: Pt; slot: number }[] = [];
  for (let seq = Math.max(0, tick - 16); seq <= tick + 3; seq++) {
    const item = itemAt(seq, apps);
    const phase = tick - seq; // <0 queued, 0 in review, >0 done
    if (phase < 0) {
      tokens.push({ item, phase: "queue", at: L.queue[-phase - 1], slot: -1 });
    } else if (phase === 0) {
      tokens.push({ item, phase: "gate", at: L.gate, slot: -1 });
    } else if (item.kind === "reject") {
      if (phase === 1) tokens.push({ item, phase: "dropped", at: L.drop, slot: -1 });
    } else {
      const slot = item.pass % GRID;
      if (item.pass >= listedCount - GRID) tokens.push({ item, phase: "listed", at: L.grid(slot), slot });
      else if (item.pass === listedCount - GRID - 1) tokens.push({ item, phase: "evicted", at: L.grid(slot), slot });
    }
  }
  const inGate = tokens.find((t) => t.phase === "gate")?.item;

  return (
    <figure className="m-0">
      <div
        ref={stage}
        className="od-stage relative w-full select-none"
        role="img"
        aria-label="Animation: open-source repositories from GitHub pass through AI review; the ones that pass are listed on opendirectory, the rest are turned away."
      >
        {/* Zone frames. */}
        <div aria-hidden="true" className="od-zone od-zone-source">
          <span className="flex items-center gap-2 text-[0.95rem]">
            <GitHubMark /> GitHub
          </span>
        </div>
        <div aria-hidden="true" className="od-zone od-zone-gate rounded-[22px] border border-line bg-paper">
          <span className="flex items-center gap-2 text-[0.95rem]">
            <Sparkles size={16} strokeWidth={1.7} className="text-blue" /> AI review
          </span>
          <div className="od-gate-checks text-[0.88rem] text-muted">
            <Review item={inGate} />
          </div>
        </div>
        <div aria-hidden="true" className="od-zone od-zone-dir rounded-[22px] border border-line bg-surface">
          <span className="flex items-center gap-2 text-[0.95rem]">
            <LogoMark size={22} /> opendirectory
            <span className="ml-auto text-[0.85rem] text-muted">{appCount} apps</span>
          </span>
        </div>

        <div aria-hidden="true" className="od-tokens">
          {tokens.map((t) => (
            <Token key={t.item.seq} {...t} narrow={narrow} />
          ))}
        </div>
      </div>
    </figure>
  );
}
