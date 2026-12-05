import { ChevronDown } from "lucide-react";
import { muscleGroupLabel } from "@/lib/exercise-form";

interface Props {
  groups: string[];
  /** "" for every muscle group. */
  value: string;
  onChange: (group: string) => void;
}

/** Narrows the Progress list to one muscle group. */
export default function MuscleGroupSelect({ groups, value, onChange }: Props) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Muscle group"
        className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-fg focus:outline-none focus:border-primary text-sm font-display font-medium appearance-none cursor-pointer"
      >
        <option value="">All muscle groups</option>
        {groups.map((g) => <option key={g} value={g}>{g ? muscleGroupLabel(g) : "Other"}</option>)}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
    </div>
  );
}
