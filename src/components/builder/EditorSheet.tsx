"use client";

import type { ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";

/**
 * The editor's overlay: a bottom sheet on phones (flush to the bottom edge, clear of the home bar,
 * at most the visible height), a centred card from md up. The header stays put and the body scrolls.
 * `tall` fixes the height, for content whose length changes while it's open (a filtered list).
 */
export default function EditorSheet({
  title, onClose, onBack, tall = false, children,
}: {
  title: string;
  onClose: () => void;
  /** Shows a back arrow, for a step inside the sheet. */
  onBack?: () => void;
  tall?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 md:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-label={title}
        className={`overlay-card bg-surface border border-border rounded-t-3xl md:rounded-2xl w-full md:max-w-md flex flex-col max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] md:max-h-[85dvh] ${
          tall ? "h-[min(85dvh,44rem)]" : ""
        }`}
      >
        <div className="flex items-center gap-1 shrink-0 px-2 pt-2">
          {onBack ? (
            <button type="button" onClick={onBack} aria-label="Go back" className="w-11 h-11 flex items-center justify-center rounded-full text-muted hover:text-fg hover:bg-elevated">
              <ArrowLeft size={20} />
            </button>
          ) : (
            <span className="w-3" />
          )}
          <h2 className="flex-1 min-w-0 truncate font-display font-semibold text-base text-fg">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-11 h-11 flex items-center justify-center rounded-full text-muted hover:text-fg hover:bg-elevated">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto overscroll-contain px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
