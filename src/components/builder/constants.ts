export type ExerciseInfo = { id: string; name: string; muscleGroup: string; warmupProtocol: string };

export const FAILURE_TECHNIQUES = [
  { value: "failure",        label: "Failure" },
  { value: "failure+llps",   label: "Failure + LLPS" },
  { value: "myo-reps",       label: "Myo-Reps" },
  { value: "static-stretch", label: "Static Stretch" },
  { value: "rpe",            label: "RPE Target" },
];

export const WARMUP_PROTOCOLS = [
  { value: "none",  label: "None" },
  { value: "1-set", label: "1 set" },
  { value: "2-set", label: "2 sets" },
  { value: "3-set", label: "3 sets" },
  { value: "4-set", label: "4 sets" },
];

export const PROGRAM_CATEGORIES = ["Strength", "Hypertrophy", "Powerlifting", "Conditioning", "Other"];

/** What the slot editor saves. */
export interface SlotChanges {
  exerciseId: string;
  setRepRanges: [number, number][];
  lastSetCount: number;
  lastSetTarget: string;
  earlySetRpe: [number, number];
  /** Only for the "rpe" technique; null otherwise. */
  lastSetRpe: [number, number] | null;
  alternateIds: [string | null, string | null];
}

/** RPE targets the editor offers. */
export const RPE_OPTIONS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

/** What the exercise sheet shows: its form, or a chooser for the exercise or one of its alternates. */
export type SlotView = "form" | "exercise" | "alternate-0" | "alternate-1";
