import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import DaySheet from "@/components/builder/DaySheet";
import WeekSheet from "@/components/builder/WeekSheet";
import type { BuilderDay } from "@/lib/types";

const day = { pdId: "pd-1", week: 2, dayIndex: 0, dayType: "push", exercises: [{}, {}] } as unknown as BuilderDay;
const press = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); };
const button = (name: string | RegExp) => screen.getByRole("button", { name });

function renderDay(target: Parameters<typeof DaySheet>[0]["target"]) {
  const handlers = { onAdd: vi.fn().mockResolvedValue(undefined), onChangeType: vi.fn().mockResolvedValue(undefined), onDelete: vi.fn().mockResolvedValue(undefined), onClose: vi.fn() };
  render(<DaySheet target={target} {...handlers} />);
  return handlers;
}

describe("DaySheet", () => {
  it("adds a day of the tapped type to the week", async () => {
    const { onAdd } = renderDay({ kind: "add", week: 3 });
    expect(screen.getByRole("dialog", { name: "Add a day to week 3" })).toBeInTheDocument();
    await press(button("Legs"));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(3, "legs");
  });

  it("adds a day with a name of its own", async () => {
    const { onAdd } = renderDay({ kind: "add", week: 1 });
    fireEvent.change(screen.getByLabelText("Custom day type"), { target: { value: "Arms" } });
    await press(button("Use"));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(1, "Arms");
  });

  it("shows the day's current type and changes it", async () => {
    const { onChangeType } = renderDay({ kind: "edit", day });
    expect(button("Push — Hypertrophy")).toHaveAttribute("aria-pressed", "true");
    await press(button("Full Body"));
    expect(onChangeType).toHaveBeenCalledExactlyOnceWith("pd-1", "full-body");
  });

  it("fills in a custom type to rename it", () => {
    renderDay({ kind: "edit", day: { ...day, dayType: "Arms" } });
    expect((screen.getByLabelText("Custom day type") as HTMLInputElement).value).toBe("Arms");
  });

  it("deletes the day only after confirming, saying how many exercises go with it", async () => {
    const { onDelete } = renderDay({ kind: "edit", day });
    fireEvent.click(button(/Delete day/));
    expect(screen.getByText("Delete day 1 and its 2 exercises?")).toBeInTheDocument();
    await press(button("Delete"));
    expect(onDelete).toHaveBeenCalledExactlyOnceWith("pd-1");
  });
});

describe("WeekSheet", () => {
  function renderWeek(dayCount = 3) {
    const handlers = { onDuplicate: vi.fn().mockResolvedValue(undefined), onDelete: vi.fn().mockResolvedValue(undefined), onClose: vi.fn() };
    render(<WeekSheet week={2} dayCount={dayCount} duplicateTargetWeek={5} {...handlers} />);
    return handlers;
  }

  it("copies the week to a new week at the end", async () => {
    const { onDuplicate } = renderWeek();
    await press(button("Copy to a new week 5"));
    expect(onDuplicate).toHaveBeenCalledOnce();
  });

  it("has nothing to copy from an empty week", () => {
    renderWeek(0);
    expect(button("Copy to a new week 5")).toBeDisabled();
  });

  it("deletes the week only after confirming", async () => {
    const { onDelete } = renderWeek();
    fireEvent.click(button(/Delete week/));
    fireEvent.click(button("Keep"));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(button(/Delete week/));
    expect(screen.getByText("Delete week 2 and its 3 days?")).toBeInTheDocument();
    await press(button("Delete"));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
