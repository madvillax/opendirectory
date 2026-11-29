/**
 * The opendirectory mascot (see /logo.svg), drawn mid-run for the hero's AI
 * reviewer: legs and arms swing from the hips and shoulders, the body bobs,
 * and three speed lines in the tertiary pastels trail behind. Facing right in its own coordinates
 * (0–256, like the logo); the caller mirrors it to face the way the apps flow.
 *
 * Pure SVG, meant to sit inside another <svg>. The swing is CSS, so the
 * caller speeds it up by adding `od-runner-fast` to a parent.
 */
export function Runner({ filterId }: { filterId: string }) {
  return (
    <g className="od-runner-bob">
      <g filter={`url(#${filterId})`} strokeLinecap="round" strokeLinejoin="round">
        {/* speed lines, trailing behind */}
        <g className="od-runner-speed" strokeWidth="9">
          <path d="M8 118 H40" stroke="var(--tint-pink)" />
          <path d="M0 146 H34" stroke="var(--tint-yellow)" />
          <path d="M10 174 H42" stroke="var(--tint-green)" />
        </g>

        {/* far leg and far arm, behind the body */}
        <g transform="translate(116 192)">
          <g className="od-runner-limb od-runner-b">
            <path d="M0 0 C 3 12, -3 22, 0 32" fill="none" stroke="#000" strokeWidth="13" />
            <ellipse cx="9" cy="37" rx="21" ry="11" fill="#000" />
            <path d="M-6 35 H20" fill="none" stroke="#fff" strokeWidth="3" />
          </g>
        </g>
        <g transform="translate(80 152)">
          <g className="od-runner-limb od-runner-a">
            <path d="M0 0 C -10 5, -17 15, -19 27" fill="none" stroke="#000" strokeWidth="12" />
            <circle cx="-20" cy="32" r="11" fill="#fff" stroke="#000" strokeWidth="5" />
          </g>
        </g>

        {/* body */}
        <circle cx="128" cy="146" r="62" fill="#000" />

        {/* face: the big "o" eye, looking ahead, and a grin */}
        <ellipse cx="140" cy="146" rx="25" ry="31" fill="#fff" />
        <ellipse cx="150" cy="148" rx="12" ry="19" fill="#000" />
        <circle cx="146" cy="138" r="4.5" fill="#fff" />
        <path d="M118 184 Q 134 196 152 184" fill="none" stroke="#fff" strokeWidth="4" />

        {/* baseball cap, brim forward */}
        <path d="M66 114 C 62 58, 182 46, 190 104 Z" fill="#000" />
        <path d="M128 54 C 134 72, 136 90, 134 106" fill="none" stroke="#fff" strokeWidth="3.5" />
        <circle cx="127" cy="53" r="7" fill="#000" stroke="#fff" strokeWidth="3.5" />
        <path d="M150 98 C 182 86, 224 90, 236 106 C 218 116, 178 116, 150 110 Z" fill="#000" stroke="#fff" strokeWidth="4" />
        <path d="M66 114 Q 126 98 190 104" fill="none" stroke="#fff" strokeWidth="4" />

        {/* near leg and near arm, in front */}
        <g transform="translate(142 194)">
          <g className="od-runner-limb od-runner-a">
            <path d="M0 0 C 3 12, -3 22, 0 32" fill="none" stroke="#000" strokeWidth="13" />
            <ellipse cx="9" cy="37" rx="21" ry="11" fill="#000" />
            <path d="M-6 35 H20" fill="none" stroke="#fff" strokeWidth="3" />
          </g>
        </g>
        <g transform="translate(182 156)">
          <g className="od-runner-limb od-runner-b">
            <path d="M0 0 C 10 6, 16 16, 18 28" fill="none" stroke="#000" strokeWidth="12" />
            <circle cx="19" cy="33" r="11" fill="#fff" stroke="#000" strokeWidth="5" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** The logo's sticker edge (white ring, thin black rim), so the runner reads on light and dark. */
export function StickerFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-25%" y="-25%" width="150%" height="150%">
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
  );
}
