import { ChevronRight } from "lucide-react";
import type { ExerciseRef } from "@/lib/types";
import { ROW_BUTTON, SECTION_LABEL } from "./sheet-styles";

/** The slot's two alternates; tapping one opens the chooser for it. */
export default function AlternatesField({
  alternates, onPick,
}: {
  alternates: [ExerciseRef | null, ExerciseRef | null];
  onPick: (index: 0 | 1) => void;
}) {
  return (
    <div className="space-y-2">
      <span className={SECTION_LABEL}>Alternates</span>
      <p className="text-xs text-subtle">What can be done instead, if the equipment is taken.</p>
      {([0, 1] as const).map((i) => {
        const alternate = alternates[i];
        return (
          <button key={i} type="button" onClick={() => onPick(i)} aria-label={alternate ? `Change alternate ${i + 1}, ${alternate.name}` : `Add alternate ${i + 1}`} className={ROW_BUTTON}>
            <span className="text-subtle w-6 shrink-0">{i + 1}</span>
            <span className={`flex-1 min-w-0 truncate ${alternate ? "" : "text-subtle"}`}>{alternate?.name ?? "Add an alternate"}</span>
            <ChevronRight size={16} className="text-subtle shrink-0" />
          </button>
        );
      })}
    </div>
  );
}
