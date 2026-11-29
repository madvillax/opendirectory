import { useEffect, useId, useRef, useState } from "react";
import { FOLDER_DROP_EVENT, FolderButton } from "./blue-folder";
import { Runner, StickerFilter } from "./runner";

/**
 * The landing-page hero: a trail of open-source repo logos rolls in from
 * GitHub, loops once, and runs through the AI reviewer (the pill). Apps that
 * pass leave on a bold ribbon as app icons (circle avatar → squircle) and drop
 * into the blue folder, which lives in the sidebar on wide screens. Rejected
 * repos are turned away at the reviewer with the reason.
 *
 * One clock drives everything. Logo `n` leaves GitHub at n × GAP seconds;
 * where it is on either track follows from that, so a frame is just "given
 * the time, where is everything". Both tracks are SVG paths measured in
 * pixels; the ribbon is re-aimed every frame at the folder's real position,
 * so it stays attached to the sidebar as the page scrolls.
 */

export interface TrainApp {
  slug: string;
  name: string;
  iconOwner: string;
  repo: string;
  score: number | null;
}

const REJECTS = [
  "Turned away: a library, not an app",
  "Turned away: no longer maintained",
  "Turned away: licence isn't open source",
  "Turned away: nothing to install",
];

const GAP = 1.5; // seconds between logos leaving GitHub
const V_IN = 50; // px per second on the incoming trail
const V_OUT = 66; // px per second on the ribbon
const START = 40; // start part-way through so the tracks are already busy
const VERDICT_FOR = 1.4; // seconds the reviewer's verdict stays up
const RUNNER_SCALE = 0.27; // the mascot, from its 256-unit drawing to about 70px tall
const RUNNER_LIFT = 12; // px between the pill's top and the mascot's shoes, so it reads as running, not standing

type Car = { n: number; kind: "app"; app: TrainApp } | { n: number; kind: "reject"; reason: string };

/** Every fourth repo is turned away. */
function carAt(n: number, apps: TrainApp[]): Car {
  if (n % 4 === 3) return { n, kind: "reject", reason: REJECTS[Math.floor(n / 4) % REJECTS.length] };
  const pass = n - Math.floor(n / 4);
  return { n, kind: "app", app: apps[pass % apps.length] };
}

// ── Geometry ─────────────────────────────────────────────────────────────────

type Pt = { x: number; y: number };
type Seg = [Pt, Pt, Pt, Pt]; // cubic Bézier

interface Layout {
  w: number;
  h: number;
  blob: Pt;
  blobW: number;
  /** Incoming trail, from GitHub (off the right edge) to the reviewer. */
  inD: string;
  github: Pt;
  narrow: boolean;
}

const toD = (segs: Seg[]) =>
  `M${segs[0][0].x},${segs[0][0].y}` + segs.map(([, a, b, c]) => `C${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y}`).join("");

function layoutFor(w: number, h: number): Layout {
  const narrow = w < 640;
  const blob = { x: w * (narrow ? 0.6 : 0.52), y: h * 0.74 };
  const blobW = narrow ? 96 : 124;
  const cx = w * (narrow ? 0.7 : 0.8);
  const cy = h * (narrow ? 0.34 : 0.3);
  const r = h * (narrow ? 0.15 : 0.17);
  const k = r * 0.5523;
  const p0 = { x: w + 40, y: cy + r };
  const entry = { x: blob.x + blobW / 2, y: blob.y };

  // In from the right, one loop, then down into the reviewer.
  const inD = toD([
    [p0, { x: p0.x - 0.45 * (p0.x - cx), y: p0.y }, { x: cx + r, y: cy + r }, { x: cx, y: cy + r }],
    [{ x: cx, y: cy + r }, { x: cx - k, y: cy + r }, { x: cx - r, y: cy + k }, { x: cx - r, y: cy }],
    [{ x: cx - r, y: cy }, { x: cx - r, y: cy - k }, { x: cx - k, y: cy - r }, { x: cx, y: cy - r }],
    [{ x: cx, y: cy - r }, { x: cx + k, y: cy - r }, { x: cx + r, y: cy - k }, { x: cx + r, y: cy }],
    [{ x: cx + r, y: cy }, { x: cx + r, y: cy + r * 2.4 }, { x: entry.x + (narrow ? 70 : 150), y: entry.y }, entry],
  ]);

  return {
    w,
    h,
    blob,
    blobW,
    inD,
    // Phones: tucked in the top corner, clear of the smaller loop.
    github: narrow ? { x: w - 70, y: 14 } : { x: w - 86, y: cy + r - 30 },
    narrow,
  };
}

/**
 * The ribbon, from the reviewer's left side to the folder: a gentle S that
 * rises out of the reviewer and dips into the folder, even when the two are
 * level. The wave scales with the distance so short ribbons don't kink.
 */
function ribbonD(from: Pt, to: Pt) {
  const dx = to.x - from.x;
  const wave = Math.min(90, Math.abs(dx) * 0.12);
  return toD([[from, { x: from.x + dx * 0.35, y: from.y - wave }, { x: to.x - dx * 0.35, y: to.y + wave }, to]]);
}

function measurer() {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  return {
    set(d: string) {
      p.setAttribute("d", d);
      return p.getTotalLength();
    },
    at(s: number) {
      return p.getPointAtLength(s);
    },
  };
}

// ── Frame ────────────────────────────────────────────────────────────────────

interface InItem {
  key: number;
  car: Car;
  x: number;
  y: number;
  opacity: number;
  warn: boolean;
}
interface OutItem {
  key: number;
  app: TrainApp;
  x: number;
  y: number;
  angle: number;
  fade: number;
}
interface Frame {
  ribbon: string;
  /** Where the ribbon ends, and how attached it is to the folder (0 = let go, 1 = attached). */
  end: Pt;
  attached: number;
  inItems: InItem[];
  outItems: OutItem[];
  puffs: { key: number; y: number; opacity: number }[];
  verdict: { text: string; ok: boolean; opacity: number } | null;
  busy: boolean;
}

function useStageSize(stage: React.RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [stage]);
  return size;
}

const GITHUB_MARK =
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z";

export function Train({ apps, appCount }: { apps: TrainApp[]; appCount: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const [frame, setFrame] = useState<Frame | null>(null);
  const ids = useId().replace(/:/g, "");
  const layout = size ? layoutFor(size.w, size.h) : null;

  useEffect(() => {
    const el = stage.current;
    if (!el || !layout || apps.length === 0) return;
    const L = layout;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inPath = measurer();
    const outPath = measurer();
    const inLen = inPath.set(L.inD);
    const travelIn = inLen / V_IN;
    const exit = { x: L.blob.x - L.blobW / 2, y: L.blob.y };

    let t = START;
    let last = performance.now();
    let raf = 0;
    let visible = true;
    let dropped = -1;
    let end: Pt | null = null;
    let attached = 1;
    // Where the ribbon rests when it lets go of the folder: level, ending inside the stage.
    const loose = { x: 16, y: L.blob.y };

    /** The folder's mouth, if it's level with the stage; null once it has scrolled out of reach. */
    const target = (): Pt | null => {
      // Whichever folder is showing: the sidebar's on wide screens, the inline one on phones.
      const folder = [...document.querySelectorAll<HTMLElement>("[data-od-folder]")].find((f) => f.offsetParent !== null);
      if (!folder) return null;
      const s = el.getBoundingClientRect();
      const f = folder.getBoundingClientRect();
      const want = { x: f.right + 2 - s.left, y: f.top + f.height * 0.62 - s.top };
      // Reaching further would drag the ribbon across the content below.
      return want.y >= -40 && want.y <= L.h + 40 ? want : null;
    };

    const tick = (now: number) => {
      // Capped so a long pause (a background tab) doesn't make everything jump.
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      if (!still) t += dt;

      const folder = target();
      const want = folder ?? loose;
      // Eased by elapsed time, not per frame, so it settles just as fast on slow devices.
      const ease = 1 - Math.exp(-dt * 10);
      end = end ? { x: end.x + (want.x - end.x) * ease, y: end.y + (want.y - end.y) * ease } : want;
      attached += ((folder ? 1 : 0) - attached) * (1 - Math.exp(-dt * 7));
      const ribbon = ribbonD(exit, end);
      const outLen = outPath.set(ribbon);
      const travelOut = outLen / V_OUT;

      const inItems: InItem[] = [];
      const outItems: OutItem[] = [];
      const puffs: Frame["puffs"] = [];
      let verdict: Frame["verdict"] = null;
      let busy = false;

      const nMax = Math.floor(t / GAP);
      const nMin = Math.max(0, Math.floor((t - travelIn - travelOut - 2) / GAP));

      for (let n = nMin; n <= nMax; n++) {
        const car = carAt(n, apps);
        const sIn = (t - n * GAP) * V_IN; // distance along the incoming trail
        const after = t - (n * GAP + travelIn); // seconds since reaching the reviewer

        if (Math.abs(after) < 0.5) busy = true;
        if (after >= 0 && after < VERDICT_FOR) {
          const opacity = Math.min(1, after / 0.15, (VERDICT_FOR - after) / 0.3);
          verdict =
            car.kind === "app"
              ? { ok: true, opacity, text: car.app.score != null ? `Listed with health ${car.app.score}` : "Listed" }
              : { ok: false, opacity, text: car.reason };
        }

        if (after < 0) {
          const p = inPath.at(sIn);
          inItems.push({ key: n, car, x: p.x, y: p.y, opacity: Math.min(1, sIn / 40), warn: car.kind === "reject" && after > -1.4 });
        } else if (car.kind === "reject") {
          if (after < 0.9) puffs.push({ key: n, y: L.blob.y - 34 - after * 44, opacity: 1 - after / 0.9 });
        } else {
          const s = after * V_OUT; // distance along the ribbon
          if (s < outLen) {
            const p = outPath.at(s);
            const q = outPath.at(Math.min(outLen, s + 1));
            outItems.push({
              key: n,
              app: car.app,
              x: p.x,
              y: p.y,
              angle: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 180,
              // Into the folder when attached; a longer fade when the ribbon has let go.
              fade: Math.min(1, (outLen - s) / (36 + (1 - attached) * 110)),
            });
          } else if (n > dropped) {
            dropped = n;
            if (!still && attached > 0.5) {
              const { slug, name, iconOwner } = car.app;
              window.dispatchEvent(new CustomEvent(FOLDER_DROP_EVENT, { detail: { slug, name, iconOwner } }));
            }
          }
        }
      }

      setFrame({ ribbon, end, attached, inItems, outItems, puffs, verdict, busy });
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    // Run only while the hero is on screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // layout is derived from size; re-run when the stage is resized.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size?.w, size?.h, apps]);

  const L = layout;
  const bars = L?.narrow ? 11 : 15;

  return (
    <div
      ref={stage}
      className="od-train relative"
      role="img"
      aria-label="Animation: open-source repositories arrive from GitHub and pass through an AI reviewer. Apps that pass ride on to the opendirectory folder; the rest are turned away with a reason."
    >
      {/* Phones have no sidebar, so the folder sits at the end of the ribbon. */}
      {L && (
        <div className="absolute left-0 z-40 lg:hidden" style={{ top: L.blob.y - 30 }}>
          <FolderButton apps={apps} appCount={appCount} width={54} placement="top" />
        </div>
      )}

      {L && frame && (
        <svg aria-hidden="true" width={L.w} height={L.h} viewBox={`0 0 ${L.w} ${L.h}`} className="pointer-events-none absolute inset-0 overflow-visible">
          <defs>
            <clipPath id={`${ids}-circle`} clipPathUnits="objectBoundingBox">
              <circle cx="0.5" cy="0.5" r="0.5" />
            </clipPath>
            <clipPath id={`${ids}-squircle`} clipPathUnits="objectBoundingBox">
              <rect width="1" height="1" rx="0.24" />
            </clipPath>
            <StickerFilter id={`${ids}-sticker`} />
            {/* Solid while it reaches the folder; fades out at its tip once it lets go. */}
            <linearGradient id={`${ids}-ribbon`} gradientUnits="userSpaceOnUse" x1={frame.end.x} y1="0" x2={frame.end.x + 150} y2="0">
              <stop offset="0" className="od-ribbon-stop" stopOpacity={frame.attached} />
              <stop offset="1" className="od-ribbon-stop" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* GitHub, where the trail comes from */}
          <g transform={`translate(${L.github.x} ${L.github.y})`}>
            <path transform="translate(0 -12)" d={GITHUB_MARK} className="od-label-mark" />
            <text x="22" y="0" dy="0.1em" className="od-train-label-text">
              GitHub
            </text>
          </g>

          {/* the incoming trail of repo logos */}
          <path d={L.inD} className="od-track" />
          {frame.inItems.map((c) => (
            <g key={`a${c.key}`} transform={`translate(${c.x} ${c.y})`} opacity={c.opacity}>
              {c.car.kind === "app" ? (
                <image
                  href={`https://github.com/${c.car.app.iconOwner}.png?size=64`}
                  x="-13"
                  y="-13"
                  width="26"
                  height="26"
                  clipPath={`url(#${ids}-circle)`}
                  className="od-car-avatar"
                />
              ) : (
                <circle r="13" className="od-car-blank" />
              )}
              <circle r="13" className={c.warn ? "od-car-ring od-car-ring-bad" : "od-car-ring"} />
            </g>
          ))}

          {/* the ribbon out to the folder, and the app icons riding it */}
          <path d={frame.ribbon} className="od-ribbon" stroke={`url(#${ids}-ribbon)`} />
          {frame.outItems.map((o) => (
            <g key={`i${o.key}`} transform={`translate(${o.x} ${o.y}) rotate(${o.angle}) scale(${0.5 + o.fade * 0.5})`} opacity={o.fade}>
              <rect x="-12" y="-12" width="24" height="24" rx="5.8" className="od-ribbon-backing" />
              <image
                href={`https://github.com/${o.app.iconOwner}.png?size=64`}
                x="-12"
                y="-12"
                width="24"
                height="24"
                clipPath={`url(#${ids}-squircle)`}
              />
            </g>
          ))}

          {/* the AI reviewer: the mascot running on top of the pill, mid-stride above it */}
          <g transform={`translate(${L.blob.x} ${L.blob.y})`}>
            {!L.narrow && (
              <g transform={`translate(${L.blobW / 2 + 12} -34)`}>
                <path d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" transform="translate(6 -4)" className="od-spark" />
                <text x="18" y="0" dy="0.1em" className="od-train-label-text">
                  AI review
                </text>
              </g>
            )}
            <g transform={`translate(${-RUNNER_SCALE * 128} ${-26 - RUNNER_LIFT - RUNNER_SCALE * 242}) scale(${RUNNER_SCALE})`}>
              <g className="od-runner">
                <Runner filterId={`${ids}-sticker`} />
              </g>
            </g>
            <rect x={-L.blobW / 2} y="-26" width={L.blobW} height="52" rx="26" className="od-blob" />
            <g className={frame.busy ? "od-bars od-bars-busy" : "od-bars"}>
              {Array.from({ length: bars }, (_, i) => {
                const x = (i - (bars - 1) / 2) * 6;
                const h = 6 + ((i * 7) % 5) * 4 + (i % 3 === 0 ? 6 : 0);
                return <rect key={i} x={x - 1.25} y={-h / 2} width="2.5" height={h} rx="1.25" style={{ animationDelay: `${(i % 5) * -0.13}s` }} />;
              })}
            </g>
            {frame.verdict && (
              <text y="48" textAnchor="middle" className={frame.verdict.ok ? "od-verdict-ok" : "od-verdict-bad"} opacity={frame.verdict.opacity}>
                {frame.verdict.text}
              </text>
            )}
          </g>

          {/* turned-away repos pop out of the top of the reviewer */}
          {frame.puffs.map((p) => (
            <g key={`p${p.key}`} transform={`translate(${L.blob.x + L.blobW / 2 - 14} ${p.y})`} opacity={p.opacity}>
              <circle r="11" className="od-puff" />
              <path d="M-4 -4 L4 4 M4 -4 L-4 4" className="od-puff-x" />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
