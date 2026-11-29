import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "../link";

/**
 * The landing footer: the opendirectory mascot (the same character as
 * /logo.svg: a round "o" in a baseball cap, waving and mid-step) standing on
 * the footer bar. It keeps the logo's sticker edge, so it reads on light and
 * dark pages alike.
 *
 * The eye follows the pointer and the hand waves on hover; both answer what
 * the visitor does, nothing moves on its own.
 */

// The eye, in the logo's own units (viewBox 0 0 256 256).
const EYE = { cx: 138, cy: 146 };
/** How far the whole eye leans towards the pointer, so the face looks, not just the pupil. */
const LEAN = 5;
/** How far the pupil travels inside the eye (eye 25×31, pupil 12×19). */
const REACH = { x: 10, y: 9 };

interface EyeParts {
  svg: React.RefObject<SVGSVGElement | null>;
  look: React.RefObject<SVGGElement | null>;
  pupil: React.RefObject<SVGGElement | null>;
  lid: React.RefObject<SVGGElement | null>;
}

function useFollowPointer({ svg, look, pupil, lid }: EyeParts) {
  useEffect(() => {
    const el = svg.current;
    const lk = look.current;
    const p = pupil.current;
    const l = lid.current;
    if (!el || !lk || !p || !l || window.matchMedia("(pointer: coarse)").matches) return;

    let frame = 0;
    let lastBlink = 0;
    const blink = () => {
      const now = performance.now();
      if (now - lastBlink < 1200) return;
      lastBlink = now;
      l.classList.remove("od-blink");
      void l.getBoundingClientRect(); // restart the animation
      l.classList.add("od-blink");
    };

    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const scale = r.width / 256;
        const dx = e.clientX - (r.left + EYE.cx * scale);
        const dy = e.clientY - (r.top + EYE.cy * scale);
        const d = Math.hypot(dx, dy) || 1;
        // Full reach once the pointer is a short way off; gentle when it's close.
        const pull = Math.min(1, d / 220);
        const ux = (dx / d) * pull;
        const uy = (dy / d) * pull;
        // CSS px on an SVG element are user units, so these stay in the logo's coordinates.
        lk.style.transform = `translate(${ux * LEAN}px, ${uy * LEAN * 0.8}px)`;
        p.style.transform = `translate(${ux * REACH.x}px, ${uy * REACH.y}px)`;
      });
    };
    // A blink when the pointer reaches the mascot, or when it's clicked.
    const onEnter = () => blink();
    window.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("click", onEnter);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("click", onEnter);
    };
  }, [svg, look, pupil, lid]);
}

/** /logo.svg, inlined so the eye and the waving hand can move. */
function Mascot() {
  const svg = useRef<SVGSVGElement>(null);
  const look = useRef<SVGGElement>(null);
  const pupil = useRef<SVGGElement>(null);
  const lid = useRef<SVGGElement>(null);
  useFollowPointer({ svg, look, pupil, lid });

  return (
    <svg ref={svg} viewBox="0 0 256 256" className="od-mascot block h-auto w-full cursor-pointer overflow-visible" aria-hidden="true">
      <defs>
        <filter id="od-footer-sticker" x="-25%" y="-25%" width="150%" height="150%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="rim" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="ring" />
          <feFlood floodColor="#000" result="black" />
          <feComposite in="black" in2="rim" operator="in" result="rimFill" />
          <feFlood floodColor="#fff" result="white" />
          <feComposite in="white" in2="ring" operator="in" result="ringFill" />
          <feMerge>
            <feMergeNode in="rimFill" />
            <feMergeNode in="ringFill" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#od-footer-sticker)" strokeLinecap="round" strokeLinejoin="round">
        {/* sparkles */}
        <path d="M30 40 L33 50 L43 53 L33 56 L30 66 L27 56 L17 53 L27 50 Z" fill="#000" />
        <path d="M214 34 L217 43 L226 46 L217 49 L214 58 L211 49 L202 46 L211 43 Z" fill="#000" />

        {/* legs and shoes */}
        <path d="M110 196 C 104 210, 92 214, 82 214" fill="none" stroke="#000" strokeWidth="13" />
        <path d="M146 198 C 150 212, 156 220, 160 226" fill="none" stroke="#000" strokeWidth="13" />
        <g transform="rotate(-24 72 214)">
          <ellipse cx="72" cy="214" rx="26" ry="14" fill="#000" />
          <path d="M52 210 Q 58 206 64 210 T 76 210 T 88 210" fill="none" stroke="#fff" strokeWidth="3" />
          <path d="M52 218 Q 58 214 64 218 T 76 218 T 88 218" fill="none" stroke="#fff" strokeWidth="3" />
        </g>
        <ellipse cx="172" cy="230" rx="26" ry="13" fill="#000" />
        <path d="M152 226 Q 162 222 174 224" fill="none" stroke="#fff" strokeWidth="3" />

        {/* the waving arm and glove, rotating from the shoulder */}
        <g className="od-mascot-arm">
          <path d="M74 150 C 58 146, 50 132, 48 118" fill="none" stroke="#000" strokeWidth="12" />
          <g fill="#fff" stroke="#000" strokeWidth="5">
            <path d="M36 118 C 28 112, 28 98, 36 94 C 34 84, 46 80, 50 88 C 52 80, 64 82, 62 92 C 70 92, 72 104, 64 110 C 62 122, 44 126, 36 118 Z" />
            <path d="M48 100 L 50 92 M56 102 L 58 94" fill="none" strokeWidth="3.5" />
          </g>
        </g>
        <path d="M184 156 C 198 160, 204 168, 206 178" fill="none" stroke="#000" strokeWidth="12" />

        {/* body */}
        <circle cx="128" cy="146" r="62" fill="#000" />

        {/* face: a big "o" eye with a shine, and a small smile */}
        <g ref={look} className="od-mascot-look">
          <g ref={lid} className="od-mascot-lid">
            <ellipse cx="138" cy="146" rx="25" ry="31" fill="#fff" />
            <g ref={pupil} className="od-mascot-pupil">
              <ellipse cx="141" cy="148" rx="12" ry="19" fill="#000" />
              <circle cx="137" cy="138" r="4.5" fill="#fff" />
            </g>
          </g>
        </g>
        <path d="M112 186 Q 128 196 146 186" fill="none" stroke="#fff" strokeWidth="4" />

        {/* baseball cap */}
        <path d="M66 114 C 62 58, 182 46, 190 104 Z" fill="#000" />
        <path d="M128 54 C 134 72, 136 90, 134 106" fill="none" stroke="#fff" strokeWidth="3.5" />
        <circle cx="127" cy="53" r="7" fill="#000" stroke="#fff" strokeWidth="3.5" />
        <path d="M150 98 C 182 86, 224 90, 236 106 C 218 116, 178 116, 150 110 Z" fill="#000" stroke="#fff" strokeWidth="4" />
        <path d="M66 114 Q 126 98 190 104" fill="none" stroke="#fff" strokeWidth="4" />

        {/* fist */}
        <g fill="#fff" stroke="#000" strokeWidth="5">
          <path d="M196 176 C 192 166, 206 160, 214 166 C 224 166, 228 178, 222 186 C 222 196, 204 198, 198 190 C 192 188, 192 180, 196 176 Z" />
          <path d="M208 172 C 212 176, 212 180, 208 184" fill="none" strokeWidth="3.5" />
        </g>
      </g>
    </svg>
  );
}

const LINKS = [
  { href: "/discover", label: "Browse apps" },
  { href: "/about", label: "How we choose apps" },
  { href: "/about#api", label: "Public API" },
  { href: "/submit", label: "Submit an app" },
];

// The tertiary pastels, in turn, so neighbouring stickers never match.
const STICKER_TINTS = ["bg-tint-pink", "bg-tint-yellow", "bg-tint-green"];

// Hand-placed down both sides on wide screens, like stickers on a laptop lid,
// clear of the headline in the middle.
const STICKER_SPOTS = [
  { side: "left", x: "2%", y: "6%", rotate: -9 },
  { side: "right", x: "3%", y: "2%", rotate: 7 },
  { side: "left", x: "9%", y: "30%", rotate: 6 },
  { side: "right", x: "8%", y: "27%", rotate: -6 },
  { side: "left", x: "0%", y: "55%", rotate: 4 },
  { side: "right", x: "1%", y: "52%", rotate: -11 },
  { side: "left", x: "7%", y: "78%", rotate: -4 },
];

export function MascotFooter({ stickers }: { stickers: { slug: string; name: string }[] }) {
  return (
    <footer className="od-footer relative mt-32 overflow-hidden sm:mt-44">
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-10">
        <ul className="mb-10 flex flex-wrap justify-center gap-2.5 md:mb-0 md:block">
          {stickers.map((c, i) => {
            const spot = STICKER_SPOTS[i % STICKER_SPOTS.length];
            return (
              <li
                key={c.slug}
                className="od-sticker md:absolute"
                data-side={spot.side}
                style={{ "--x": spot.x, "--y": spot.y, "--r": `${spot.rotate}deg` } as CSSProperties}
              >
                <Link
                  href={`/categories/${c.slug}`}
                  className={`block whitespace-nowrap rounded-full border-[1.5px] border-ink px-4 py-1.5 text-[0.95rem] text-on-tint transition-colors hover:bg-ink hover:text-canvas ${STICKER_TINTS[i % STICKER_TINTS.length]}`}
                >
                  {c.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="relative flex flex-col items-center text-center md:pt-6">
          <h2 className="od-footer-title font-display max-w-[13ch]">Your next favourite app is open source.</h2>
          <p className="mt-5 max-w-[40ch] text-[1.05rem] leading-relaxed text-muted">
            Made one? Submit it now and it can be listed when opendirectory opens to everyone.
          </p>
          <Link
            href="/submit"
            className="mt-8 inline-flex items-center whitespace-nowrap rounded-full bg-ink px-6 py-3 text-[1.05rem] text-canvas transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            Submit your app for review
          </Link>
        </div>

        {/* Standing on the bar below: the shoes overlap its top edge. */}
        <div className="od-mascot-wrap relative z-10 mx-auto mt-6">
          <Mascot />
        </div>
      </div>

      <div className="relative bg-ink text-canvas">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 pb-10 pt-12 sm:flex-row sm:items-end sm:justify-between sm:px-10">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem]">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="opacity-70 transition-opacity hover:opacity-100">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-[0.85rem] opacity-50">opendirectory. Open-source software, made easy to find.</p>
        </div>
      </div>
    </footer>
  );
}
