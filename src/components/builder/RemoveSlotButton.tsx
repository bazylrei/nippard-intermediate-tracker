"use client";

import { useState } from "react";

/** "Remove from day", which asks to confirm before calling `onRemove`. */
export default function RemoveSlotButton({ name, onRemove }: { name: string; onRemove: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function remove() {
    setRemoving(true);
    await onRemove();
    setRemoving(false);
    setConfirming(false);
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="w-full py-2 text-sm font-medium text-danger hover:opacity-80">
        Remove from day
      </button>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2">
      <span className="text-sm text-danger truncate">Remove {name}?</span>
      <div className="flex items-center gap-3 shrink-0">
        <button type="button" onClick={remove} disabled={removing} className="text-sm font-semibold text-danger disabled:opacity-50">
          {removing ? "Removing…" : "Remove"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="text-sm text-muted hover:text-fg">Keep</button>
      </div>
    </div>
  );
}
