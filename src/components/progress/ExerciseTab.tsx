import { muscleGroupsTrained, type ExerciseProgress } from "@/lib/exercise-progress";
import type { WeightUnit } from "@/lib/units";
import EmptyState from "@/components/widgets/EmptyState";
import ExerciseProgressCard from "./ExerciseProgressCard";
import MuscleGroupSelect from "./MuscleGroupSelect";

interface Props {
  /** Most-trained first. */
  progress: ExerciseProgress[];
  nameOf: (id: string) => string;
  muscleGroupOf: (id: string) => string;
  unit: WeightUnit;
  /** The muscle group shown; "" for all. Kept by the page, in the address. */
  group: string;
  onGroupChange: (group: string) => void;
}

/** Every exercise trained, as trend cards, narrowed by muscle group; most-trained first. */
export default function ExerciseTab({ progress, nameOf, muscleGroupOf, unit, group, onGroupChange }: Props) {
  if (progress.length === 0) {
    return <EmptyState message="No exercise data yet — complete your first workout to start tracking." />;
  }
  const groups = muscleGroupsTrained(progress, muscleGroupOf);
  // A group in the address that isn't trained (an old link, an edited workout) falls back to all.
  const shownGroup = groups.includes(group) ? group : "";
  const shown = shownGroup ? progress.filter((p) => muscleGroupOf(p.exerciseId) === shownGroup) : progress;

  return (
    <div className="space-y-4">
      <MuscleGroupSelect groups={groups} value={shownGroup} onChange={onGroupChange} />
      <div className="space-y-2.5">
        {shown.map((p) => <ExerciseProgressCard key={p.exerciseId} progress={p} name={nameOf(p.exerciseId)} unit={unit} />)}
      </div>
    </div>
  );
}
