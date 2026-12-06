"use client";

import type { BuilderDay, BuilderExercise } from "@/lib/types";
import { ChevronDown, ChevronRight, MoreHorizontal, Plus } from "lucide-react";
import { FAILURE_TECHNIQUES } from "./constants";
import { setsSummary } from "@/lib/set-targets";
import DayTitle from "./DayTitle";

interface Props {
  week: number;
  days: BuilderDay[];
  expanded: boolean;
  isOwner: boolean;
  onToggle: () => void;
  /** Opens the week's sheet (copy, delete). */
  onWeekActions: () => void;
  /** Opens a day's sheet (type, delete). */
  onDayActions: (day: BuilderDay) => void;
  onEditExercise: (exercise: BuilderExercise, index: number, count: number) => void;
  onAddExercise: (pdId: string) => void;
  onAddDay: () => void;
}

/** One week of the editor. Every control is at least 44px; a row opens its sheet, where its actions live. */
export default function WeekCard({
  week, days, expanded, isOwner, onToggle, onWeekActions, onDayActions, onEditExercise, onAddExercise, onAddDay,
}: Props) {
  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden">
      <div className="flex items-center">
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex-1 min-h-14 flex items-center gap-2 pl-4 text-left">
          {expanded ? <ChevronDown size={18} className="text-subtle shrink-0" /> : <ChevronRight size={18} className="text-subtle shrink-0" />}
          <span className="font-display font-semibold text-base text-fg">Week {week}</span>
          <span className="text-sm text-subtle">{days.length} {days.length === 1 ? "day" : "days"}</span>
        </button>
        {isOwner && (
          <button type="button" onClick={onWeekActions} aria-label={`Week ${week} actions`} className="w-12 h-14 flex items-center justify-center text-muted hover:text-fg">
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t border-border">
          {days.length === 0 && <p className="px-4 py-4 text-sm text-subtle">No days yet — add one below.</p>}

          {days.map((day) => (
            <div key={day.pdId} className="border-b border-border/60 last:border-b-0">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => onDayActions(day)}
                  aria-label={`Day ${day.dayIndex + 1} settings`}
                  className="w-full min-h-12 flex items-center gap-2 px-4 bg-elevated/40 text-left"
                >
                  <DayTitle day={day} />
                  <MoreHorizontal size={18} className="text-subtle shrink-0" />
                </button>
              ) : (
                <div className="min-h-12 flex items-center px-4 bg-elevated/40"><DayTitle day={day} /></div>
              )}

              {day.exercises.map((ex, i) => {
                const summary = (
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] text-fg font-medium truncate">{ex.name}</p>
                    <p className="text-sm text-subtle mt-0.5 truncate">
                      {setsSummary(ex.setRepRanges)} · {FAILURE_TECHNIQUES.find((f) => f.value === ex.lastSetTarget)?.label ?? ex.lastSetTarget}
                    </p>
                  </div>
                );
                return isOwner ? (
                  <button
                    key={ex.pdeId}
                    type="button"
                    onClick={() => onEditExercise(ex, i, day.exercises.length)}
                    aria-label={`Edit ${ex.name}`}
                    className="w-full min-h-14 flex items-center gap-3 px-4 py-2 text-left hover:bg-elevated/40 transition-colors"
                  >
                    {summary}
                    <ChevronRight size={18} className="text-subtle shrink-0" />
                  </button>
                ) : (
                  <div key={ex.pdeId} className="min-h-14 flex items-center gap-3 px-4 py-2">{summary}</div>
                );
              })}

              {isOwner && (
                <div className="px-4 pb-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onAddExercise(day.pdId)}
                    className="w-full min-h-11 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-sm font-medium text-muted hover:text-primary hover:border-primary transition-colors"
                  >
                    <Plus size={16} /> Add exercise
                  </button>
                </div>
              )}
            </div>
          ))}

          {isOwner && (
            <div className="border-t border-border p-3">
              <button type="button" onClick={onAddDay} className="w-full min-h-11 flex items-center justify-center gap-1.5 rounded-xl bg-elevated text-sm font-medium text-fg hover:bg-border transition-colors">
                <Plus size={16} /> Add day
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
