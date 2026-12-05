import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import AddExerciseModal from "@/components/builder/AddExerciseModal";
import type { ExerciseInfo } from "@/components/builder/constants";

const ex = (id: string, name: string, muscleGroup: string): ExerciseInfo => ({ id, name, muscleGroup, warmupProtocol: "none" });
const exercises = [ex("bench", "Bench Press", "Chest"), ex("row", "Cable Row", "Back"), ex("fly", "Cable Fly", "Chest")];

function renderModal(onAdd = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  const { container } = render(<AddExerciseModal allExercises={exercises} onAdd={onAdd} onClose={onClose} />);
  return { onAdd, onClose, container };
}

const exerciseButton = (name: string) => screen.queryByRole("button", { name });
const chip = (name: string) => within(screen.getByRole("group", { name: "Muscle group" })).getByRole("button", { name });

describe("AddExerciseModal", () => {
  it("doesn't focus the search on open, so a phone keyboard doesn't cover the list", () => {
    renderModal();
    expect(screen.getByRole("searchbox", { name: "Search exercises" })).not.toHaveFocus();
  });

  it("is sized to the visible screen (dvh), so its top is never off-screen", () => {
    const { container } = renderModal();
    expect(container.querySelector(".overlay-card")?.className).toMatch(/dvh/);
    expect(container.querySelector(".overlay-card")?.className).not.toMatch(/\d+vh\b/);
  });

  it("narrows the list to one muscle group with a chip, and back with All", () => {
    renderModal();
    expect(chip("All")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(chip("Back"));
    expect(chip("Back")).toHaveAttribute("aria-pressed", "true");
    expect(exerciseButton("Cable Row")).toBeInTheDocument();
    expect(exerciseButton("Bench Press")).not.toBeInTheDocument();

    fireEvent.click(chip("All"));
    expect(exerciseButton("Bench Press")).toBeInTheDocument();
  });

  it("filters by search within the chosen group", () => {
    renderModal();
    fireEvent.click(chip("Chest"));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cable" } });
    expect(exerciseButton("Cable Fly")).toBeInTheDocument();
    expect(exerciseButton("Cable Row")).not.toBeInTheDocument();
    expect(exerciseButton("Bench Press")).not.toBeInTheDocument();
  });

  it("says so when nothing matches", () => {
    renderModal();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    expect(screen.getByText("No exercises match.")).toBeInTheDocument();
  });

  it("adds the picked exercise", async () => {
    const { onAdd } = renderModal();
    await act(async () => { fireEvent.click(exerciseButton("Cable Fly")!); });
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("fly");
  });

  it("closes when the backdrop is tapped, not the card", () => {
    const { onClose, container } = renderModal();
    fireEvent.click(container.querySelector(".overlay-card")!);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector(".overlay-backdrop")!);
    expect(onClose).toHaveBeenCalledOnce();
  });
});
