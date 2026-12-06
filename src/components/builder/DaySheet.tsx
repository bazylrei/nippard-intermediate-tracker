"use client";

import { useState } from "react";
import type { BuilderDay } from "@/lib/types";
import { dayLabel } from "@/lib/day-types";
import EditorSheet from "./EditorSheet";
import DayTypePicker from "./DayTypePicker";
import ConfirmDeleteButton from "./ConfirmDeleteButton";
import { SECTION_LABEL } from "./sheet-styles";

/** Adding a day to a week, or a day's own settings. */
export type DayTarget = { kind: "add"; week: number } | { kind: "edit"; day: BuilderDay };

/** Choose a new day's type, or change a day's type and delete it. */
export default function DaySheet({
  target, onAdd, onChangeType, onDelete, onClose,
}: {
  target: DayTarget;
  onAdd: (week: number, dayType: string) => Promise<void>;
  onChangeType: (pdId: string, dayType: string) => Promise<void>;
  onDelete: (pdId: string) => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    await action();
    setBusy(false);
  }

  if (target.kind === "add") {
    return (
      <EditorSheet title={`Add a day to week ${target.week}`} onClose={onClose}>
        <DayTypePicker disabled={busy} onSelect={(type) => run(() => onAdd(target.week, type))} />
      </EditorSheet>
    );
  }

  const { day } = target;
  return (
    <EditorSheet title={`Day ${day.dayIndex + 1} — ${dayLabel(day.dayType)}`} onClose={onClose}>
      <div className="space-y-6">
        <div className="space-y-2">
          <span className={SECTION_LABEL}>Day type</span>
          <DayTypePicker current={day.dayType} disabled={busy} onSelect={(type) => run(() => onChangeType(day.pdId, type))} />
        </div>
        <ConfirmDeleteButton
          label="Delete day"
          question={`Delete day ${day.dayIndex + 1} and its ${day.exercises.length} exercises?`}
          onConfirm={() => onDelete(day.pdId)}
        />
      </div>
    </EditorSheet>
  );
}
