import { GRADE_LABELS, type Health, type HealthGrade, type SignalTone } from "@/lib/health";

const GRADE_COLOR: Record<HealthGrade, string> = {
  excellent: "var(--good)",
  healthy: "var(--good)",
  fair: "var(--ok)",
  "at-risk": "var(--bad)",
  unknown: "var(--unknown)",
};

const TONE_COLOR: Record<SignalTone, string> = {
  good: "var(--good)",
  ok: "var(--ok)",
  bad: "var(--bad)",
  unknown: "var(--unknown)",
};

/** Compact score used in lists. */
export function HealthBadge({ health }: { health: Health }) {
  const color = GRADE_COLOR[health.grade];
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 tabular-nums"
      title={`Project health: ${GRADE_LABELS[health.grade]}${health.score !== null ? ` (${health.score}/100)` : ""}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: color }} />
      <span className="text-muted">{health.score ?? "Not measured"}</span>
      <span className="sr-only">health, {GRADE_LABELS[health.grade]}</span>
    </span>
  );
}

/** Small ring for the app page's info strip. */
export function HealthRing({ health, size = 44 }: { health: Health; size?: number }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const pct = health.score ?? 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={GRADE_COLOR[health.grade]}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/** Full breakdown for the app page. */
export function HealthPanel({ health }: { health: Health }) {
  return (
    <section aria-labelledby="health-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="health-heading" className="font-display text-[1.6rem]">
          Project health
        </h2>
        <p className="text-[0.92rem] text-muted">
          <span className="text-ink">{health.score ?? "–"}</span>/100 · {GRADE_LABELS[health.grade]}
        </p>
      </div>
      <ul className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {health.signals.map((s) => (
          <li key={s.key}>
            <div className="flex items-baseline justify-between gap-3 text-[0.92rem]">
              <span>{s.label}</span>
              <span className="tabular-nums text-faint">
                {Math.round(s.points)} of {s.max}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${(s.points / s.max) * 100}%`, background: TONE_COLOR[s.tone] }} />
            </div>
            <p className="mt-1.5 text-[0.84rem] text-muted">{s.detail}</p>
          </li>
        ))}
      </ul>
      {!health.measured && (
        <p className="mt-5 text-[0.88rem] text-muted">
          This project isn&apos;t hosted on GitHub, so activity can&apos;t be measured automatically yet.
        </p>
      )}
    </section>
  );
}
