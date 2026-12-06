"use client";

import { useState } from "react";
import { DAY_TYPE_PRESETS } from "@/lib/day-types";
import { BUTTON_PRIMARY, FIELD } from "./sheet-styles";

/** The day-type presets as large tiles, plus a custom name. `current` is highlighted. */
export default function DayTypePicker({
  current, disabled = false, onSelect,
}: {
  current?: string;
  disabled?: boolean;
  onSelect: (dayType: string) => void;
}) {
  const isCustom = current !== undefined && !DAY_TYPE_PRESETS.some((p) => p.value === current);
  const [custom, setCustom] = useState(isCustom ? current : "");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {DAY_TYPE_PRESETS.map((preset) => {
          const active = preset.value === current;
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onSelect(preset.value)}
              className={`min-h-12 px-3 rounded-xl text-sm text-left leading-tight transition-colors disabled:opacity-50 ${
                active ? "bg-primary text-primary-fg" : "bg-elevated text-fg hover:bg-primary/15"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => { e.preventDefault(); if (custom.trim()) onSelect(custom.trim()); }}
      >
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Or name it: Arms, Glutes, HIIT…"
          aria-label="Custom day type"
          className={FIELD}
        />
        <button type="submit" disabled={disabled || !custom.trim()} className={`${BUTTON_PRIMARY} shrink-0`}>
          Use
        </button>
      </form>
    </div>
  );
}
