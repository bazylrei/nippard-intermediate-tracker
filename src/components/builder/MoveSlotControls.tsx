"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { BUTTON_SECONDARY, SECTION_LABEL } from "./sheet-styles";

/** Moves the exercise one place up or down in its day, straight away. */
export default function MoveSlotControls({
  index, count, onMove,
}: {
  /** 0-based position in the day. */
  index: number;
  count: number;
  onMove: (toIndex: number) => Promise<void>;
}) {
  const [moving, setMoving] = useState(false);

  async function move(toIndex: number) {
    setMoving(true);
    await onMove(toIndex);
    setMoving(false);
  }

  if (count < 2) return null;
  return (
    <div className="space-y-2">
      <span className={SECTION_LABEL}>Order · {index + 1} of {count}</span>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => move(index - 1)} disabled={moving || index === 0} className={BUTTON_SECONDARY}>
          <ArrowUp size={16} /> Move up
        </button>
        <button type="button" onClick={() => move(index + 1)} disabled={moving || index === count - 1} className={BUTTON_SECONDARY}>
          <ArrowDown size={16} /> Move down
        </button>
      </div>
    </div>
  );
}
