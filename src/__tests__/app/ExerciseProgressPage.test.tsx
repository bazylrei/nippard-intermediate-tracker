import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
const params = vi.hoisted(() => ({ exerciseId: "bench" }));
vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => params }));
vi.mock("@/lib/auth", () => ({ getSignedInUser: vi.fn().mockResolvedValue({ id: "user-1" }) }));
const db = vi.hoisted(() => ({ getCompletedWorkoutSets: vi.fn() }));
vi.mock("@/lib/db", () => db);
vi.mock("@/hooks/useExerciseCatalog", () => ({
  useExerciseCatalog: () => ({ nameOf: (id: string) => (id === "bench" ? "Bench Press" : id), muscleGroupOf: (id: string) => (id === "bench" ? "chest" : ""), options: [] }),
}));
vi.mock("@/hooks/useWeightUnit", () => ({ useWeightUnit: () => "kg" }));

import ExerciseProgressPage from "@/app/(main)/progress/exercises/[exerciseId]/page";

const set = (exerciseId: string, weightKg: number, reps: number) => ({ exerciseId, weightKg, reps });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  params.exerciseId = "bench";
  db.getCompletedWorkoutSets.mockResolvedValue([
    { sessionId: "s1", completedAt: "2026-11-01T10:00:00Z", dayType: "upper-a", sets: [set("bench", 100, 8), set("bench", 100, 7), set("row", 60, 10)] },
    { sessionId: "s2", completedAt: "2026-11-04T10:00:00Z", dayType: "lower-a", sets: [set("squat", 120, 5)] },
    { sessionId: "s3", completedAt: "2026-11-08T10:00:00Z", dayType: "upper-b", sets: [set("bench", 105, 5)] },
  ]);
});

describe("Exercise progress", () => {
  it("names the exercise and its muscle group, and leads back to Progress on that group", async () => {
    render(<ExerciseProgressPage />);
    expect(await screen.findByRole("heading", { name: "Bench Press" })).toBeInTheDocument();
    expect(screen.getByText("Chest")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Progress" })).toHaveAttribute("href", "/progress?group=chest");
  });

  it("sums it up: how many workouts, and the best top set", async () => {
    render(<ExerciseProgressPage />);
    await screen.findByRole("heading", { name: "Bench Press" });
    expect(screen.getByText("Workouts").nextElementSibling).toHaveTextContent("2");
    expect(screen.getByText("Best top set").nextElementSibling).toHaveTextContent("105 kg × 5");
  });

  it("lists only the workouts it was done in, newest first, each opening that workout", async () => {
    render(<ExerciseProgressPage />);
    await screen.findByRole("heading", { name: "History" });
    const rows = screen.getAllByRole("link").filter((l) => l.getAttribute("href")?.startsWith("/history/"));
    expect(rows.map((r) => r.getAttribute("href"))).toEqual(["/history/s3", "/history/s1"]);
    expect(within(rows[1]).getByText("100 kg × 8")).toBeInTheDocument();
    expect(within(rows[1]).getByText(/2 sets/)).toBeInTheDocument();
    expect(within(rows[1]).getByText("Upper — Strength")).toBeInTheDocument();
  });

  it("says so for an exercise not done in any finished workout", async () => {
    params.exerciseId = "curl";
    render(<ExerciseProgressPage />);
    expect(await screen.findByText(/haven't done this exercise/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to Progress" })).toHaveAttribute("href", "/progress");
  });

  it("explains instead of loading forever when loading fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.getCompletedWorkoutSets.mockRejectedValue(new Error("offline"));
    render(<ExerciseProgressPage />);
    expect(await screen.findByText(/Couldn't load this exercise's workouts/)).toBeInTheDocument();
  });

  it("sends a signed-out visitor to sign in", async () => {
    const auth = await import("@/lib/auth");
    vi.mocked(auth.getSignedInUser).mockResolvedValueOnce(null);
    render(<ExerciseProgressPage />);
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/auth"));
  });
});
