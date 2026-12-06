/** Controls in the editor's sheets: at least 44px tall, so they're easy to hit with a thumb. */
const BUTTON = "min-h-11 px-4 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50";

export const BUTTON_PRIMARY = `${BUTTON} bg-primary text-primary-fg hover:opacity-90`;
export const BUTTON_SECONDARY = `${BUTTON} bg-elevated text-fg hover:bg-border`;
export const BUTTON_DANGER = `${BUTTON} text-danger hover:bg-danger/10`;

/** A tappable row that opens something: label on the left, value and chevron on the right. */
export const ROW_BUTTON =
  "w-full min-h-12 flex items-center gap-3 px-3 rounded-xl bg-elevated border border-border text-left text-sm text-fg hover:border-primary transition-colors";

export const FIELD =
  "w-full min-h-11 bg-elevated border border-border rounded-xl px-3 text-base md:text-sm text-fg focus:outline-none focus:border-primary";

export const SECTION_LABEL = "block text-xs font-semibold uppercase tracking-wide text-subtle";
