import { describe, it, expect, vi, beforeEach } from "vitest";

const update = vi.hoisted(() => vi.fn());
const eq = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ createClient: () => ({ from: () => ({ update }) }) }));

import { updateProgramDayExercise } from "@/lib/db";

beforeEach(() => {
  vi.clearAllMocks();
  update.mockReturnValue({ eq });
  eq.mockResolvedValue({ data: null, error: null });
});

describe("updateProgramDayExercise", () => {
  it("saves each set's range with the summary columns in the same update", async () => {
    await updateProgramDayExercise("pde-1", {
      exerciseId: "bench", sets: { setRepRanges: [[6, 8], [10, 12]], lastSetCount: 1 }, lastSetTarget: "myo-reps",
    });
    expect(update).toHaveBeenCalledExactlyOnceWith({
      set_targets: [{ min: 6, max: 8 }, { min: 10, max: 12 }],
      rep_range_min: 6, rep_range_max: 12, early_set_count: 1, last_set_count: 1,
      exercise_id: "bench", last_set_target: "myo-reps",
    });
    expect(eq).toHaveBeenCalledWith("id", "pde-1");
  });

  it("leaves the sets alone when they aren't being changed", async () => {
    await updateProgramDayExercise("pde-1", { exerciseId: "row" });
    expect(update).toHaveBeenCalledExactlyOnceWith({ exercise_id: "row" });
  });
});
