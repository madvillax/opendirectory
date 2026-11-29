import { useEffect, useId, useRef } from "react";

/** Fired on window each time an app lands in the folder. */
export const FOLDER_DROP_EVENT = "od-folder-drop";

/**
 * A macOS-style blue folder: the place the hero's ribbon delivers apps to.
 * Marked with data-od-folder so the hero can find whichever copy is visible
 * (the sidebar's on wide screens, an inline one on phones) and aim at it.
 * Its front flap dips open each time an app drops in.
 */
export function BlueFolder({ width = 64, className = "" }: { width?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onDrop = () => {
      el.classList.remove("od-folder-open");
      void el.getBoundingClientRect(); // restart the animation
      el.classList.add("od-folder-open");
    };
    window.addEventListener(FOLDER_DROP_EVENT, onDrop);
    return () => window.removeEventListener(FOLDER_DROP_EVENT, onDrop);
  }, []);

  return (
    <span ref={ref} data-od-folder="" className={`od-folder block ${className}`} style={{ width }}>
      <svg viewBox="0 0 64 52" width={width} height={(width * 52) / 64} aria-hidden="true" className="block overflow-visible">
        <defs>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cc2fa" />
            <stop offset="1" stopColor="#3f97ee" />
          </linearGradient>
          <linearGradient id={`${id}-back`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4f9fec" />
            <stop offset="1" stopColor="#2f7fd8" />
          </linearGradient>
        </defs>
        {/* back plate with the tab */}
        <path d="M4 9a4 4 0 0 1 4-4h15.5a4 4 0 0 1 2.9 1.2L30 10h26a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill={`url(#${id}-back)`} />
        {/* a sheet of paper peeking out */}
        <rect x="9" y="13" width="46" height="14" rx="2" fill="#fff" opacity="0.92" />
        {/* front flap */}
        <g className="od-folder-flap">
          <rect x="4" y="17" width="56" height="31" rx="4" fill={`url(#${id}-front)`} />
          <path d="M8 17.6h48" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  );
}
