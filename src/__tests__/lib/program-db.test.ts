import { describe, it, expect, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadFullProgram } from "@/lib/program-db";
import { BUILDER_DAY_SELECT, mapRawDay, type RawDay } from "@/lib/db/builder";

// program_day_exercises can reference exercises more than once (its own exercise
// and, since alternates, up to two more). An embed that doesn't name which
// relationship it means is refused by the API, so every embed must name it.
const MAIN_FK = "exercises!program_day_exercises_exercise_id_fkey(";

const exerciseRow = {
  id: "bench", name: "Bench Press", muscle_group: "chest",
  rest_min: 90, rest_max: 120, warmup_protocol: "3-set", form_note: null, youtube_url: null, instructions: null,
  is_bodyweight: false, weight_per_side: false,
};
// Alternates are exercises in their own right: own id, own flags, own rest and warm-up.
const dbBenchRow = { ...exerciseRow, id: "alt-db-bench-press", name: "DB Bench Press", weight_per_side: true, rest_min: 120, rest_max: 150, warmup_protocol: "2-set" };
const machineRow = { ...exerciseRow, id: "alt-machine-press", name: "Machine Press" };
const slotRow = {
  position: 0, rep_range_min: 6, rep_range_max: 10, early_set_count: 2, last_set_count: 1,
  early_set_rpe_min: 7, early_set_rpe_max: 8, last_set_rpe_min: null, last_set_rpe_max: null,
  last_set_target: "failure", exercises: exerciseRow, alternate_1: dbBenchRow, alternate_2: machineRow,
};

const followedProgram = (slot: Record<string, unknown>) => ({
  id: "prog-1", name: "Nippard Intermediate",
  program_days: [{ week: 1, day_index: 0, day_type: "upper-a", program_day_exercises: [slot] }],
});

/**
 * A client whose tables answer with canned rows and remember the columns each was
 * asked for, and which user each was filtered to. `prefs` is the preferences
 * query's answer: by default, following a one-day program.
 */
function fakeClient(slot: Record<string, unknown> = slotRow, prefs: unknown = { data: { program: followedProgram(slot) }, error: null }) {
  const selected: Record<string, string> = {};
  const filters: Record<string, unknown[]> = {};
  const rows: Record<string, unknown> = {
    user_preferences: prefs,
    warmup_protocols: { data: [{ id: "3-set", steps: ["a", "b", "c"] }], error: null },
    failure_techniques: { data: [{ id: "failure", label: "Failure", description: "Go to failure" }], error: null },
  };
  const client = {
    from: (table: string) => {
      const query: Record<string, unknown> = {};
      query.select = vi.fn((columns: string) => { selected[table] = columns; return query; });
      query.eq = vi.fn((...args: unknown[]) => { filters[table] = args; return query; });
      query.maybeSingle = vi.fn(async () => rows[table]);
      query.then = (resolve: (r: unknown) => unknown) => Promise.resolve(rows[table]).then(resolve);
      return query;
    },
  };
  return { client: client as unknown as SupabaseClient, selected, filters };
}

describe("loadFullProgram", () => {
  it("names the exercises relationship in its embed, so extra references to exercises can't make it ambiguous", async () => {
    const { client, selected } = fakeClient();
    await loadFullProgram(client, "user-1");
    expect(selected.user_preferences).toContain(MAIN_FK);
    expect(selected.user_preferences).not.toMatch(/[ ,(]exercises\(/);
  });

  it("maps a slot's exercise with its prescription", async () => {
    const { client } = fakeClient();
    const loaded = await loadFullProgram(client, "user-1");
    const exercise = loaded!.program[0].days[0].exercises[0];
    expect(exercise).toMatchObject({
      id: "bench", name: "Bench Press", muscleGroup: "chest", repRange: [6, 10], earlySetCount: 2, lastSetCount: 1,
      restSeconds: [90, 120], warmupProtocol: "3-set",
    });
    expect(loaded!.programId).toBe("prog-1");
  });
});

describe("loadFullProgram — per-set rep ranges", () => {
  const setsOf = async (over: Record<string, unknown>) => {
    const { client } = fakeClient({ ...slotRow, ...over });
    const loaded = await loadFullProgram(client, "user-1");
    return loaded!.program[0].days[0].exercises[0];
  };

  it("asks for the slot's per-set ranges", async () => {
    const { client, selected } = fakeClient();
    await loadFullProgram(client, "user-1");
    expect(selected.user_preferences).toContain("set_targets");
  });

  it("gives every set the slot's range when none are stored", async () => {
    expect((await setsOf({ set_targets: null })).setRepRanges).toEqual([[6, 10], [6, 10], [6, 10]]);
  });

  it("uses each set's own stored range, for the exercise and its alternates", async () => {
    const bench = await setsOf({ set_targets: [{ min: 5, max: 6 }, { min: 6, max: 8 }, { min: 10, max: 12 }] });
    expect(bench.setRepRanges).toEqual([[5, 6], [6, 8], [10, 12]]);
    expect(bench.alternates[0].setRepRanges).toEqual([[5, 6], [6, 8], [10, 12]]);
  });

  it("ignores stored ranges that don't match the number of sets", async () => {
    expect((await setsOf({ set_targets: [{ min: 5, max: 6 }] })).setRepRanges).toEqual([[6, 10], [6, 10], [6, 10]]);
  });
});

describe("loadFullProgram — the program followed", () => {
  it("reads the user's own followed program, through the named relationship, in the same query as their preferences", async () => {
    const { client, selected, filters } = fakeClient();
    const loaded = await loadFullProgram(client, "user-1");
    expect(filters.user_preferences).toEqual(["user_id", "user-1"]);
    expect(selected.user_preferences).toContain("program:programs!user_preferences_active_program_id_fkey(");
    expect(loaded).toMatchObject({ programId: "prog-1", programName: "Nippard Intermediate" });
  });

  it("following none (no program set), loads an empty schedule rather than failing", async () => {
    const { client } = fakeClient(slotRow, { data: { program: null }, error: null });
    const loaded = await loadFullProgram(client, "user-1");
    expect(loaded).toMatchObject({ program: [], programId: null, programName: null });
    expect(loaded!.warmupSteps["3-set"]).toEqual(["a", "b", "c"]); // the rest still loads
  });

  it("treats an account with no preferences yet as following none", async () => {
    const { client } = fakeClient(slotRow, { data: null, error: null });
    expect(await loadFullProgram(client, "user-1")).toMatchObject({ program: [], programId: null });
  });

  it("is null when the followed program can't be loaded", async () => {
    const { client } = fakeClient(slotRow, { data: null, error: { message: "offline" } });
    expect(await loadFullProgram(client, "user-1")).toBeNull();
  });
});

describe("loadFullProgram — alternates", () => {
  const MAIN_AND_ALTERNATE_FKS = [
    "alternate_1:exercises!program_day_exercises_alternate_1_exercise_id_fkey(",
    "alternate_2:exercises!program_day_exercises_alternate_2_exercise_id_fkey(",
  ];

  it("loads both alternates with each slot, through their own named relationships", async () => {
    const { client, selected } = fakeClient();
    await loadFullProgram(client, "user-1");
    for (const embed of MAIN_AND_ALTERNATE_FKS) expect(selected.user_preferences).toContain(embed);
  });

  it("builds each alternate as a full exercise: its own id, flags, rest and warm-up, and the slot's sets, reps and RPE", async () => {
    const { client } = fakeClient();
    const loaded = await loadFullProgram(client, "user-1");
    const bench = loaded!.program[0].days[0].exercises[0];

    expect(bench.alternates.map((a) => a.id)).toEqual(["alt-db-bench-press", "alt-machine-press"]);
    expect(bench.alternates[0]).toMatchObject({
      name: "DB Bench Press", weightPerSide: true, restSeconds: [120, 150], warmupProtocol: "2-set",
      repRange: [6, 10], earlySetRpe: [7, 8], earlySetCount: 2, lastSetCount: 1, alternates: [],
    });
    expect(bench.weightPerSide).toBe(false); // the main exercise keeps its own flags
  });

  it("has fewer alternates for a slot that has fewer", async () => {
    const { client } = fakeClient({ ...slotRow, alternate_2: null });
    const loaded = await loadFullProgram(client, "user-1");
    expect(loaded!.program[0].days[0].exercises[0].alternates.map((a) => a.id)).toEqual(["alt-db-bench-press"]);
  });

  it("has none for a slot with no alternates", async () => {
    const { client } = fakeClient({ ...slotRow, alternate_1: null, alternate_2: null });
    const loaded = await loadFullProgram(client, "user-1");
    expect(loaded!.program[0].days[0].exercises[0].alternates).toEqual([]);
  });
});

describe("builder queries", () => {
  it("name the exercises relationship in their embed", () => {
    expect(BUILDER_DAY_SELECT).toContain(MAIN_FK);
    expect(BUILDER_DAY_SELECT).not.toMatch(/[ ,(]exercises\(/);
  });

  it("load each slot's alternates through their own named relationships", () => {
    expect(BUILDER_DAY_SELECT).toContain("alternate_1:exercises!program_day_exercises_alternate_1_exercise_id_fkey(id, name)");
    expect(BUILDER_DAY_SELECT).toContain("alternate_2:exercises!program_day_exercises_alternate_2_exercise_id_fkey(id, name)");
  });

  it("map a slot's alternates, keeping an empty one in its place", () => {
    const day = mapRawDay({
      id: "pd-1", week: 1, day_index: 0, day_type: "push",
      program_day_exercises: [{
        ...slotRow, id: "pde-1", set_targets: null, exercises: { id: "bench", name: "Bench Press", warmup_protocol: "3-set" },
        alternate_1: null, alternate_2: { id: "machine", name: "Machine Press" },
      }],
    } as unknown as RawDay);
    expect(day.exercises[0].alternates).toEqual([null, { id: "machine", name: "Machine Press" }]);
  });
});
