"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import EditorSheet from "./EditorSheet";
import ConfirmDeleteButton from "./ConfirmDeleteButton";
import { BUTTON_SECONDARY } from "./sheet-styles";

/** A week's actions: copy it to a new week at the end, or delete it. */
export default function WeekSheet({
  week, dayCount, duplicateTargetWeek, onDuplicate, onDelete, onClose,
}: {
  week: number;
  dayCount: number;
  duplicateTargetWeek: number;
  onDuplicate: () => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
}) {
  const [duplicating, setDuplicating] = useState(false);

  async function duplicate() {
    setDuplicating(true);
    await onDuplicate();
    setDuplicating(false);
  }

  return (
    <EditorSheet title={`Week ${week}`} onClose={onClose}>
      <div className="space-y-3">
        <button type="button" onClick={duplicate} disabled={duplicating || dayCount === 0} className={`${BUTTON_SECONDARY} w-full`}>
          <Copy size={16} /> {duplicating ? "Copying…" : `Copy to a new week ${duplicateTargetWeek}`}
        </button>
        <ConfirmDeleteButton
          label="Delete week"
          question={`Delete week ${week} and its ${dayCount} ${dayCount === 1 ? "day" : "days"}?`}
          onConfirm={onDelete}
        />
      </div>
    </EditorSheet>
  );
}
