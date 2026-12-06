"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { BUTTON_DANGER } from "./sheet-styles";

/** A destructive action at the bottom of a sheet, which asks to confirm in place. */
export default function ConfirmDeleteButton({
  label, question, confirmLabel = "Delete", onConfirm,
}: {
  label: string;
  question: string;
  /** The confirming button's word: "Delete", "Remove"… */
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={`${BUTTON_DANGER} w-full`}>
        <Trash2 size={16} /> {label}
      </button>
    );
  }
  return (
    <div className="rounded-xl border border-danger/40 bg-danger/10 p-3 space-y-2">
      <p className="text-sm text-danger">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-xl text-sm font-medium bg-surface text-fg">Keep</button>
        <button type="button" onClick={confirm} disabled={busy} className="min-h-11 rounded-xl text-sm font-semibold bg-danger/15 text-danger border border-danger/40 disabled:opacity-50">
          {busy ? "…" : confirmLabel}
        </button>
      </div>
    </div>
  );
}
