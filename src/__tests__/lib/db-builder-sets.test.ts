import { describe, it, expect, vi, beforeEach } from "vitest";

const update = vi.hoisted(() => vi.fn());
const eq = vi.hoisted(() => vi.fn());
const rpc = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ createClient: () => ({ from, rpc }) }));

import { moveProgramDayExercise, updateProgramDayExercise, updateProgramDayType } from "@/lib/db";

beforeEach(() => {
  vi.clearAllMocks();
  from.mockReturnValue({ update });
  update.mockReturnValue({ eq });
  eq.mockResolvedValue({ data: null, error: null });
  rpc.mockResolvedValue({ data: null, error: null });
});

describe("updateProgramDayExercise", () => {
  it("saves each set's range with the summary columns, RPE targets and alternates, in one update", async () => {
    await updateProgramDayExercise("pde-1", {
      exerciseId: "bench", sets: { setRepRanges: [[6, 8], [10, 12]], lastSetCount: 1 }, lastSetTarget: "rpe",
      earlySetRpe: [7, 8], lastSetRpe: [8.5, 9.5], alternateIds: ["db-bench", null],
    });
    expect(from).toHaveBeenCalledWith("program_day_exercises");
    expect(update).toHaveBeenCalledExactlyOnceWith({
      set_targets: [{ min: 6, max: 8 }, { min: 10, max: 12 }],
      rep_range_min: 6, rep_range_max: 12, early_set_count: 1, last_set_count: 1,
      exercise_id: "bench", last_set_target: "rpe",
      early_set_rpe_min: 7, early_set_rpe_max: 8, last_set_rpe_min: 8.5, last_set_rpe_max: 9.5,
      alternate_1_exercise_id: "db-bench", alternate_2_exercise_id: null,
    });
    expect(eq).toHaveBeenCalledWith("id", "pde-1");
  });

  it("clears the last-set RPE when the technique no longer uses it", async () => {
    await updateProgramDayExercise("pde-1", { lastSetRpe: null });
    expect(update).toHaveBeenCalledExactlyOnceWith({ last_set_rpe_min: null, last_set_rpe_max: null });
  });

  it("leaves everything else alone", async () => {
    await updateProgramDayExercise("pde-1", { exerciseId: "row" });
    expect(update).toHaveBeenCalledExactlyOnceWith({ exercise_id: "row" });
  });
});

describe("moving and renaming", () => {
  it("moves a slot to an index through the database function", async () => {
    await moveProgramDayExercise("pde-1", 2);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("move_program_day_exercise", { p_id: "pde-1", p_to_index: 2 });
  });

  it("fails loudly when the move is refused", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "slot not editable", code: "42501" } });
    await expect(moveProgramDayExercise("pde-1", 0)).rejects.toThrow();
  });

  it("changes a day's type", async () => {
    await updateProgramDayType("pd-1", "legs");
    expect(from).toHaveBeenCalledWith("program_days");
    expect(update).toHaveBeenCalledExactlyOnceWith({ day_type: "legs" });
    expect(eq).toHaveBeenCalledWith("id", "pd-1");
  });
});
