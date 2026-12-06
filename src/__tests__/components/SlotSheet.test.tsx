import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import SlotSheet, { type SlotTarget } from "@/components/builder/SlotSheet";
import type { ExerciseInfo } from "@/components/builder/constants";
import type { BuilderExercise } from "@/lib/types";

const ex = (id: string, name: string, muscleGroup: string): ExerciseInfo => ({ id, name, muscleGroup, warmupProtocol: "none" });
const catalog = [ex("bench", "Bench Press", "Chest"), ex("db-bench", "DB Bench Press", "Chest"), ex("row", "Cable Row", "Back")];
const slot: BuilderExercise = {
  pdeId: "pde-1", exerciseId: "bench", name: "Bench Press", position: 1,
  setRepRanges: [[6, 8], [8, 10]], lastSetCount: 1, lastSetTarget: "failure",
  earlySetRpeMin: 7, earlySetRpeMax: 8, lastSetRpeMin: null, lastSetRpeMax: null, warmupProtocol: "2-set",
  alternates: [{ id: "db-bench", name: "DB Bench Press" }, null],
};
const editing = (over: Partial<Extract<SlotTarget, { kind: "edit" }>> = {}): SlotTarget => ({ kind: "edit", exercise: slot, index: 1, count: 3, ...over });

function renderSheet(target: SlotTarget = editing()) {
  const handlers = {
    onAdd: vi.fn().mockResolvedValue(undefined),
    onSave: vi.fn().mockResolvedValue(undefined),
    onRemove: vi.fn().mockResolvedValue(undefined),
    onMove: vi.fn().mockResolvedValue(undefined),
    onClose: vi.fn(),
  };
  const view = render(<SlotSheet target={target} allExercises={catalog} {...handlers} />);
  return { ...handlers, ...view };
}

const press = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); };
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const saved = (onSave: ReturnType<typeof vi.fn>) => onSave.mock.calls[0][1];

describe("SlotSheet — adding", () => {
  it("is a tall sheet with the chooser; the search doesn't open the keyboard on its own", () => {
    renderSheet({ kind: "add", pdId: "pd-1" });
    expect(screen.getByRole("dialog", { name: "Add exercise" }).className).toMatch(/dvh/);
    expect(screen.getByRole("searchbox", { name: "Search exercises" })).not.toHaveFocus();
  });

  it("narrows by muscle group and adds the picked exercise to the day", async () => {
    const { onAdd } = renderSheet({ kind: "add", pdId: "pd-1" });
    fireEvent.click(within(screen.getByRole("group", { name: "Muscle group" })).getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("button", { name: "Bench Press" })).toBeNull();
    await press(button("Cable Row"));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("pd-1", "row");
  });

  it("shows the new exercise's settings in the same sheet, without closing it", () => {
    const { rerender, onClose } = renderSheet({ kind: "add", pdId: "pd-1" });
    const sheet = screen.getByRole("dialog");
    rerender(<SlotSheet target={editing()} allExercises={catalog} onAdd={vi.fn()} onSave={vi.fn()} onRemove={vi.fn()} onMove={vi.fn()} onClose={onClose} />);
    expect(screen.getByRole("dialog", { name: "Bench Press" })).toBe(sheet);
  });
});

describe("SlotSheet — sets", () => {
  it("shows a row per set with its own range, the last one tagged with the technique", () => {
    renderSheet();
    expect(field("Set 1 least reps").value).toBe("6");
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[1]).getByText("Failure")).toBeInTheDocument();
  });

  it("adds a set copying the last, edits a range, and saves every set", async () => {
    const { onSave } = renderSheet();
    fireEvent.click(button("Add set"));
    fireEvent.change(field("Set 3 most reps"), { target: { value: "12" } });
    await press(button(/Save/));
    expect(saved(onSave)).toMatchObject({ setRepRanges: [[6, 8], [8, 10], [8, 12]], lastSetCount: 1 });
  });

  it("won't save a range whose most is below its least, and says why", async () => {
    const { onSave } = renderSheet();
    fireEvent.change(field("Set 1 most reps"), { target: { value: "4" } });
    await press(button(/Save/));
    expect(screen.getByRole("alert")).toHaveTextContent("Set 1: the most reps can't be fewer than the least.");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("uses 16px inputs on phones, so iOS doesn't zoom in when one is tapped", () => {
    renderSheet();
    expect(field("Set 1 least reps").className).toMatch(/\btext-base\b/);
  });
});

describe("SlotSheet — effort, alternates, order", () => {
  it("edits the working-set RPE, and asks for a last-set RPE only with the RPE technique", async () => {
    const { onSave } = renderSheet();
    expect(screen.queryByLabelText("Last set RPE lowest")).toBeNull();
    fireEvent.change(screen.getByLabelText("Working sets RPE highest"), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText("Last set technique"), { target: { value: "rpe" } });
    fireEvent.change(screen.getByLabelText("Last set RPE lowest"), { target: { value: "8.5" } });
    await press(button(/Save/));
    expect(saved(onSave)).toMatchObject({ earlySetRpe: [7, 9], lastSetTarget: "rpe", lastSetRpe: [8.5, 9] });
  });

  it("sets an alternate from the chooser (not offering the main exercise), and clears one", async () => {
    const { onSave } = renderSheet();
    fireEvent.click(button("Add alternate 2"));
    expect(screen.getByRole("dialog", { name: "Alternate 2" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Bench Press" })).toBeNull();
    fireEvent.click(button("Cable Row"));
    fireEvent.click(button("Change alternate 1, DB Bench Press"));
    fireEvent.click(button("No alternate"));
    await press(button(/Save/));
    expect(saved(onSave)).toMatchObject({ alternateIds: [null, "row"] });
  });

  it("goes back to the form from a chooser without changing anything", () => {
    renderSheet();
    fireEvent.click(button("Change exercise, Bench Press"));
    fireEvent.click(button("Go back"));
    expect(button("Change exercise, Bench Press")).toBeInTheDocument();
  });

  it("moves the exercise up or down straight away, and not past either end", async () => {
    const { onMove } = renderSheet();
    expect(screen.getByText("Order · 2 of 3")).toBeInTheDocument();
    await press(button("Move up"));
    expect(onMove).toHaveBeenCalledWith("pde-1", 0);
    await press(button("Move down"));
    expect(onMove).toHaveBeenCalledWith("pde-1", 2);
  });

  it("disables moving past the ends, and hides ordering for a day's only exercise", () => {
    const { unmount } = renderSheet(editing({ index: 0, count: 2 }));
    expect(button("Move up")).toBeDisabled();
    unmount();
    renderSheet(editing({ index: 0, count: 1 }));
    expect(screen.queryByRole("button", { name: "Move up" })).toBeNull();
  });

  it("removes the exercise only after confirming", async () => {
    const { onRemove } = renderSheet();
    fireEvent.click(button(/Remove from day/));
    fireEvent.click(button("Keep"));
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(button(/Remove from day/));
    await press(button("Remove"));
    expect(onRemove).toHaveBeenCalledExactlyOnceWith("pde-1");
  });

  it("closes from the backdrop, the close button, or Cancel", () => {
    const { onClose, container } = renderSheet();
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector(".overlay-backdrop")!);
    fireEvent.click(button("Close"));
    fireEvent.click(button("Cancel"));
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
