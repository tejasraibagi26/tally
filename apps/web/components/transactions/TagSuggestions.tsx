import { suggestTags } from "@tally/core/tagView";

/**
 * Tags already in use, one tap each, narrowed by what's typed. Used by the
 * transaction panel and the rule form. Mouse down doesn't take focus, so an
 * input that saves on blur doesn't save half a word first.
 */
export function TagSuggestions({ known, applied, typed, onPick }: { known: string[]; applied: string[]; typed: string; onPick: (tag: string) => void }) {
  return suggestTags(known, applied, typed).map((t) => (
    <button
      key={t}
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPick(t)}
      aria-label={`Add tag ${t}`}
      className="h-7 max-w-full truncate px-2.5 rounded-full border border-border text-[12.5px] text-text-2 hover:border-border-strong hover:text-text transition-colors"
    >
      + {t}
    </button>
  ));
}
