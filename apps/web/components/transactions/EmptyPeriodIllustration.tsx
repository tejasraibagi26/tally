const DAY_COLS = [30, 40, 50, 60, 70, 80, 90];
const DAY_ROWS = [52, 64];
const HIGHLIGHTED_DAY = { cx: 60, cy: 64 };

/**
 * Replaces the plain Receipt icon for "no transactions in {month}" — a
 * calendar card that's checked a date and come up empty, rather than a
 * generic empty-inbox icon. Still, like every empty state. Goes in
 * EmptyState's `illustration` prop.
 */
export function EmptyPeriodIllustration() {
  return (
    <svg viewBox="0 0 120 96" width={112} height={90} role="presentation" aria-hidden="true">
      <g>
        <rect x={44} y={14} width={6} height={14} rx={3} fill="var(--border-strong)" />
        <rect x={70} y={14} width={6} height={14} rx={3} fill="var(--border-strong)" />
        <rect x={18} y={24} width={84} height={62} rx={12} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={2} />
        <rect x={30} y={34} width={60} height={8} rx={4} fill="var(--brand)" />
        {DAY_ROWS.flatMap((cy) =>
          DAY_COLS.filter((cx) => !(cx === HIGHLIGHTED_DAY.cx && cy === HIGHLIGHTED_DAY.cy)).map((cx) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.2} fill="var(--border)" />
          )),
        )}
        <circle cx={HIGHLIGHTED_DAY.cx} cy={HIGHLIGHTED_DAY.cy} r={3.5} fill="var(--brand)" />
        <circle
          cx={HIGHLIGHTED_DAY.cx}
          cy={HIGHLIGHTED_DAY.cy}
          r={7}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={1.5}
          opacity={0.4}
        />
      </g>
    </svg>
  );
}
