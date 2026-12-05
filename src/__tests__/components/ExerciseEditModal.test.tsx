import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import ExerciseEditModal from "@/components/builder/ExerciseEditModal";
import type { ExerciseInfo } from "@/components/builder/constants";
import type { BuilderExercise } from "@/lib/types";

const ex = (id: string, name: string, muscleGroup: string): ExerciseInfo => ({ id, name, muscleGroup, warmupProtocol: "none" });
const exercises = [ex("bench", "Bench Press", "Chest"), ex("row", "Cable Row", "Back")];
const slot = {
  pdeId: "pde-1", exerciseId: "bench", name: "Bench Press",
  setRepRanges: [[6, 8], [8, 10]], lastSetCount: 1, lastSetTarget: "failure",
} as unknown as BuilderExercise;

function renderModal() {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onRemove = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(<ExerciseEditModal exercise={slot} allExercises={exercises} onSave={onSave} onRemove={onRemove} onClose={onClose} />);
  return { onSave, onRemove, onClose };
}

const press = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); };
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe("ExerciseEditModal", () => {
  it("shows a row per set with its own range, the last one tagged with the technique", () => {
    renderModal();
    expect(field("Set 1 least reps").value).toBe("6");
    expect(field("Set 2 most reps").value).toBe("10");
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText("Failure")).toBeInTheDocument();
    expect(within(rows[0]).queryByText("Failure")).toBeNull();
  });

  it("adds a set copying the last, edits a range, and saves every set", async () => {
    const { onSave } = renderModal();
    fireEvent.click(button("Add set"));
    fireEvent.change(field("Set 3 most reps"), { target: { value: "12" } });
    await press(button(/Save/));
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      exerciseId: "bench", setRepRanges: [[6, 8], [8, 10], [8, 12]], lastSetCount: 1, lastSetTarget: "failure",
    });
  });

  it("removes a set, and keeps the last-set count within the sets left", async () => {
    const { onSave } = renderModal();
    fireEvent.click(button("More sets with the technique"));
    expect(screen.getByText("2 sets")).toBeInTheDocument();
    fireEvent.click(button("Remove set 1"));
    expect(button("Remove set 1")).toBeDisabled(); // the only set left
    await press(button(/Save/));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ setRepRanges: [[8, 10]], lastSetCount: 1 }));
  });

  it("won't save a range whose most is below its least, and says why", async () => {
    const { onSave } = renderModal();
    fireEvent.change(field("Set 1 most reps"), { target: { value: "4" } });
    await press(button(/Save/));
    expect(screen.getByRole("alert")).toHaveTextContent("Set 1: the most reps can't be fewer than the least.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("changes the slot's exercise through the chooser, filtered by muscle group", async () => {
    const { onSave } = renderModal();
    fireEvent.click(button("Bench Press"));
    fireEvent.click(within(screen.getByRole("group", { name: "Muscle group" })).getByRole("button", { name: "Back" }));
    expect(screen.getAllByRole("button", { name: "Bench Press" })).toHaveLength(1); // only the toggle showing the current choice
    fireEvent.click(button("Cable Row"));
    await press(button(/Save/));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ exerciseId: "row" }));
  });

  it("removes the slot only after confirming", async () => {
    const { onRemove } = renderModal();
    fireEvent.click(button("Remove from day"));
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(button("Keep"));
    fireEvent.click(button("Remove from day"));
    await press(button("Remove"));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
