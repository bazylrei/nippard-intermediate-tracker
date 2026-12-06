import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeekCard from "@/components/builder/WeekCard";
import type { BuilderDay, BuilderExercise } from "@/lib/types";

const slot = (pdeId: string, name: string, ranges: [number, number][]) => ({
  pdeId, exerciseId: pdeId, name, position: 0, setRepRanges: ranges, lastSetCount: 1, lastSetTarget: "failure",
  warmupProtocol: "2-set", alternates: [null, null],
}) as unknown as BuilderExercise;
const bench = slot("pde-1", "Bench Press", [[6, 8], [8, 10], [10, 12]]);
const fly = slot("pde-2", "Cable Fly", [[12, 15]]);
const day: BuilderDay = { pdId: "pd-1", week: 1, dayIndex: 0, dayType: "push", exercises: [bench, fly] };

function renderCard(isOwner = true) {
  const handlers = {
    onToggle: vi.fn(), onWeekActions: vi.fn(), onDayActions: vi.fn(), onEditExercise: vi.fn(), onAddExercise: vi.fn(), onAddDay: vi.fn(),
  };
  render(<WeekCard week={1} days={[day]} expanded isOwner={isOwner} {...handlers} />);
  return handlers;
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("WeekCard", () => {
  it("shows each set's range in an exercise's summary", () => {
    renderCard();
    expect(screen.getByText(/3 sets · 6–8, 8–10, 10–12 reps/)).toBeInTheDocument();
  });

  it("opens an exercise's sheet from its row, with its place in the day", () => {
    const { onEditExercise } = renderCard();
    fireEvent.click(button("Edit Cable Fly"));
    expect(onEditExercise).toHaveBeenCalledExactlyOnceWith(fly, 1, 2);
  });

  it("opens the week's and the day's sheets, and adds exercises and days", () => {
    const h = renderCard();
    fireEvent.click(button("Week 1 actions"));
    fireEvent.click(button("Day 1 settings"));
    fireEvent.click(button(/Add exercise/));
    fireEvent.click(button(/Add day/));
    expect(h.onWeekActions).toHaveBeenCalledOnce();
    expect(h.onDayActions).toHaveBeenCalledExactlyOnceWith(day);
    expect(h.onAddExercise).toHaveBeenCalledExactlyOnceWith("pd-1");
    expect(h.onAddDay).toHaveBeenCalledOnce();
  });

  it("has no small icons: every control is at least 44px tall", () => {
    renderCard();
    for (const b of screen.getAllByRole("button")) expect(b.className).toMatch(/\b(min-h-1[1-4]|h-1[1-4])\b/);
  });

  it("is read-only for someone who can't edit", () => {
    renderCard(false);
    // Only the week's expand/collapse toggle.
    expect(screen.getAllByRole("button")).toEqual([screen.getByRole("button", { expanded: true })]);
    expect(screen.getByText("Bench Press")).toBeInTheDocument();
  });
});
