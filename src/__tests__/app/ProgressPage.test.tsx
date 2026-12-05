import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
const search = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => search.params }));
vi.mock("@/lib/auth", () => ({ getSignedInUser: vi.fn().mockResolvedValue({ id: "user-1" }) }));
const db = vi.hoisted(() => ({ getCompletedWorkoutSets: vi.fn(), getWeeklyVolume: vi.fn(), logBodyWeight: vi.fn() }));
vi.mock("@/lib/db", () => db);
const names: Record<string, string> = { bench: "Bench Press", curl: "Curl", fly: "Cable Fly" };
const groups: Record<string, string> = { bench: "chest", curl: "biceps", fly: "chest" };
vi.mock("@/hooks/useExerciseCatalog", () => ({
  useExerciseCatalog: () => ({ nameOf: (id: string) => names[id], muscleGroupOf: (id: string) => groups[id], options: [] }),
}));
vi.mock("@/hooks/useWeightUnit", () => ({ useWeightUnit: () => "kg" }));

import ProgressPage from "@/app/(main)/progress/page";

const sets = (...ids: string[]) => ids.map((exerciseId) => ({ exerciseId, weightKg: 20, reps: 10 }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  search.params = new URLSearchParams();
  db.getCompletedWorkoutSets.mockResolvedValue([
    { sessionId: "s1", completedAt: "2026-11-01T10:00:00Z", dayType: "push", sets: sets("bench", "curl") },
    { sessionId: "s2", completedAt: "2026-11-03T10:00:00Z", dayType: "push", sets: sets("bench", "fly") },
    { sessionId: "s3", completedAt: "2026-11-05T10:00:00Z", dayType: "push", sets: sets("bench", "fly") },
  ]);
  db.getWeeklyVolume.mockResolvedValue({ weeks: [], missingBodyWeight: false });
});

const exerciseNames = () => screen.getAllByRole("link").map((l) => l.querySelector("p")!.textContent);

describe("Progress — exercises", () => {
  it("lists the exercises trained, most workouts first, from one batch of loads", async () => {
    render(<ProgressPage />);
    await screen.findByRole("combobox", { name: "Muscle group" });
    expect(exerciseNames()).toEqual(["Bench Press", "Cable Fly", "Curl"]);
    expect(db.getCompletedWorkoutSets).toHaveBeenCalledTimes(1);
    expect(db.getCompletedWorkoutSets).toHaveBeenCalledWith("user-1");
  });

  it("opens on the muscle group in the address, so coming back from an exercise keeps it", async () => {
    search.params = new URLSearchParams("group=chest");
    render(<ProgressPage />);
    expect(await screen.findByRole("combobox", { name: "Muscle group" })).toHaveValue("chest");
    expect(exerciseNames()).toEqual(["Bench Press", "Cable Fly"]);
  });

  it("puts a new muscle group in the address, keeping the tab", async () => {
    render(<ProgressPage />);
    fireEvent.change(await screen.findByRole("combobox", { name: "Muscle group" }), { target: { value: "biceps" } });
    expect(router.replace).toHaveBeenCalledWith("/progress?group=biceps", { scroll: false });
  });

  it("keeps the muscle group when switching tabs", async () => {
    search.params = new URLSearchParams("group=chest");
    render(<ProgressPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Volume/ }));
    expect(router.replace).toHaveBeenCalledWith("/progress?tab=volume&group=chest", { scroll: false });
  });

  it("explains instead of loading forever when loading fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.getCompletedWorkoutSets.mockRejectedValue(new Error("offline"));
    render(<ProgressPage />);
    expect(await screen.findByText(/Couldn't load your progress/)).toBeInTheDocument();
  });
});
