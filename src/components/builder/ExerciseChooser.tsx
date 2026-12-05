"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { ExerciseInfo } from "./constants";
import { filterExercises, groupByMuscle, muscleGroupsOf } from "./exercise-filter";

/**
 * Search box + muscle-group chips + the matching exercises, grouped. Fills its parent's height:
 * the search and chips stay put and only the list scrolls. The search isn't focused on open,
 * so a phone keyboard doesn't cover the list before anyone asks to type.
 */
export default function ExerciseChooser({
  exercises,
  selectedId,
  disabled = false,
  onPick,
}: {
  exercises: ExerciseInfo[];
  /** Highlighted as the current choice, if any. */
  selectedId?: string;
  disabled?: boolean;
  onPick: (exerciseId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);

  const groups = muscleGroupsOf(exercises);
  const matches = filterExercises(exercises, query, group);

  return (
    <div className="flex flex-col min-h-0 flex-1 gap-3">
      <label className="relative shrink-0 block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
        <input
          type="search"
          placeholder="Search exercises…"
          aria-label="Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoCorrect="off"
          autoCapitalize="off"
          className="w-full bg-elevated border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-fg focus:outline-none focus:border-primary"
        />
      </label>

      <div role="group" aria-label="Muscle group" className="shrink-0 -mx-5 px-5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {[null, ...groups].map((g) => {
          const active = g === group;
          return (
            <button
              key={g ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setGroup(g)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                active ? "bg-primary text-primary-fg" : "bg-elevated text-muted hover:text-fg"
              }`}
            >
              {g ?? "All"}
            </button>
          );
        })}
      </div>

      <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 -mx-1 px-1">
        {groupByMuscle(matches).map(([name, list]) => (
          <section key={name} aria-label={name}>
            <p className="sticky top-0 bg-surface text-xs text-subtle font-semibold uppercase tracking-wide px-1 py-1.5">
              {name}
            </p>
            {list.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onPick(ex.id)}
                disabled={disabled}
                className={`w-full text-left px-2 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50 ${
                  ex.id === selectedId ? "bg-primary/10 text-primary" : "text-fg hover:bg-elevated"
                }`}
              >
                {ex.name}
              </button>
            ))}
          </section>
        ))}
        {matches.length === 0 && <p className="text-xs text-subtle text-center py-6">No exercises match.</p>}
      </div>
    </div>
  );
}
