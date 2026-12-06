import { RPE_OPTIONS } from "./constants";
import { SECTION_LABEL } from "./sheet-styles";

const selectClass =
  "flex-1 min-h-11 bg-elevated border border-border rounded-xl px-3 text-base md:text-sm text-fg focus:outline-none focus:border-primary";

/** An RPE target, lowest–highest, from two dropdowns (easy to set with a thumb, no keyboard). */
export default function RpeRangeField({
  label, value, onChange,
}: {
  label: string;
  value: [number, number];
  onChange: (value: [number, number]) => void;
}) {
  return (
    <div className="space-y-2">
      <span className={SECTION_LABEL}>{label}</span>
      <div className="flex items-center gap-2">
        <select aria-label={`${label} lowest`} value={value[0]} onChange={(e) => onChange([Number(e.target.value), value[1]])} className={selectClass}>
          {RPE_OPTIONS.map((r) => <option key={r} value={r}>RPE {r}</option>)}
        </select>
        <span className="text-subtle">–</span>
        <select aria-label={`${label} highest`} value={value[1]} onChange={(e) => onChange([value[0], Number(e.target.value)])} className={selectClass}>
          {RPE_OPTIONS.map((r) => <option key={r} value={r}>RPE {r}</option>)}
        </select>
      </div>
    </div>
  );
}
