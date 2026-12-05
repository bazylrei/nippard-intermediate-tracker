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
const startNextWorkout = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useStartNextWorkout", () => ({ useStartNextWorkout: () => startNextWorkout }));
const followed = vi.hoisted(() => ({ programId: "p1" as string | null, ready: true }));
vi.mock("@/context/ProgramContext", () => ({ useProgramContext: () => followed }));

import ProgressPage from "@/app/(main)/progress/page";

const sets = (...ids: string[]) => ids.map((exerciseId) => ({ exerciseId, weightKg: 20, reps: 10 }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  search.params = new URLSearchParams();
  followed.programId = "p1";
  followed.ready = true;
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

describe("Progress — before anything is logged", () => {
  beforeEach(() => {
    db.getCompletedWorkoutSets.mockResolvedValue([]);
  });

  it("says what will show here instead of empty tabs", async () => {
    render(<ProgressPage />);
    expect(await screen.findByRole("heading", { name: "Your progress shows up here" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Volume" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "Muscle group" })).toBeNull();
  });

  it("following a program, starts its next workout, or offers another program", async () => {
    render(<ProgressPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Start a workout/ }));
    expect(startNextWorkout).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Choose a different program" })).toHaveAttribute("href", "/programs");
  });

  it("following none, offers to browse programs or create one", async () => {
    followed.programId = null;
    render(<ProgressPage />);
    expect(await screen.findByRole("link", { name: /Browse programs/ })).toHaveAttribute("href", "/programs");
    expect(screen.getByRole("link", { name: /Create your own/ })).toHaveAttribute("href", "/programs?new=1");
    expect(screen.queryByRole("button", { name: /Start a workout/ })).toBeNull();
  });

  it("doesn't ask to choose a program while the followed one is still loading", async () => {
    followed.programId = null;
    followed.ready = false;
    render(<ProgressPage />);
    expect(await screen.findByRole("button", { name: /Start a workout/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Browse programs/ })).toBeNull();
  });

  it("still shows the tabs when only volume is logged", async () => {
    db.getWeeklyVolume.mockResolvedValue({ weeks: [{ week: 1, volume: 1000, byRegion: { chest: 1000, back: 0, shoulders: 0, arms: 0, legs: 0, core: 0, other: 0 } }], missingBodyWeight: false });
    render(<ProgressPage />);
    expect(await screen.findByRole("button", { name: /Volume/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Your progress shows up here" })).toBeNull();
  });
});
