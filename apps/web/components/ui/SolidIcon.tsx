import { SOLID_ICONS, type SolidIconKey } from "@tally/core/solidIcons";

/** A solid icon in the current text colour. Decorative: name its meaning beside it. */
export function SolidIcon({ name, size, className }: { name: SolidIconKey; size: number; className?: string }) {
  return (
    <svg viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden="true" className={className}>
      <path d={SOLID_ICONS[name]} />
    </svg>
  );
}
