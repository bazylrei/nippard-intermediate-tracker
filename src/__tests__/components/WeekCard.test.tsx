import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeekCard from "@/components/builder/WeekCard";
import type { BuilderDay, BuilderExercise } from "@/lib/types";

const bench = {
  pdeId: "pde-1", exerciseId: "bench", name: "Bench Press", position: 0,
  setRepRanges: [[6, 8], [8, 10], [10, 12]], lastSetCount: 1, lastSetTarget: "failure", warmupProtocol: "2-set",
} as unknown as BuilderExercise;
const day: BuilderDay = { pdId: "pd-1", week: 1, dayIndex: 0, dayType: "push", exercises: [bench] };

function renderCard(isOwner: boolean) {
  const onEditExercise = vi.fn();
  render(
    <WeekCard
      week={1} days={[day]} expanded isOwner={isOwner} confirmDelete={null} deletingKey={null}
      duplicatingWeek={null} duplicateTargetWeek={2}
      onToggle={vi.fn()} onAskDelete={vi.fn()} onCancelDelete={vi.fn()} onDeleteWeek={vi.fn()}
      onDeleteDay={vi.fn()} onDuplicate={vi.fn()} onEditExercise={onEditExercise}
      onAddExercise={vi.fn()} onAddDay={vi.fn()}
    />,
  );
  return { onEditExercise };
}

describe("WeekCard", () => {
  it("shows each set's range in an exercise's summary", () => {
    renderCard(true);
    expect(screen.getByText(/3 sets · 6–8, 8–10, 10–12 reps/)).toBeInTheDocument();
  });

  it("opens the editor when the exercise row is tapped, with no edit and delete icons beside it", () => {
    const { onEditExercise } = renderCard(true);
    fireEvent.click(screen.getByRole("button", { name: "Edit Bench Press" }));
    expect(onEditExercise).toHaveBeenCalledExactlyOnceWith(bench);
    expect(screen.queryByRole("button", { name: /Delete Bench Press|Remove Bench Press/ })).toBeNull();
  });

  it("is a plain row for someone who can't edit", () => {
    renderCard(false);
    expect(screen.queryByRole("button", { name: "Edit Bench Press" })).toBeNull();
    expect(screen.getByText("Bench Press")).toBeInTheDocument();
  });
});
