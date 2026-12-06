import { ArrowLeft, ChevronRight, Globe, Lock, Users } from "lucide-react";
import type { BuilderProgram } from "@/lib/types";

interface Props {
  program: BuilderProgram;
  isOwner: boolean;
  onBack: () => void;
  onEdit: () => void;
  onTogglePublic: () => void;
}

/** The program's name and facts; tapping them opens its details. Back and Public/Private are full-size buttons. */
export default function ProgramEditorHeader({ program, isOwner, onBack, onEdit, onTogglePublic }: Props) {
  const facts = (
    <>
      <span className="block font-display font-bold text-xl text-fg leading-tight truncate">{program.name}</span>
      <span className="flex items-center gap-3 mt-1 flex-wrap text-sm text-subtle">
        {program.category && <span className="bg-elevated text-muted px-2 py-0.5 rounded-full text-xs">{program.category}</span>}
        <span>{program.totalWeeks} {program.totalWeeks === 1 ? "week" : "weeks"}</span>
        <span className="flex items-center gap-1"><Users size={13} /> {program.userCount} {program.userCount === 1 ? "user" : "users"}</span>
      </span>
      {program.description && <span className="block text-sm text-subtle mt-1 line-clamp-2">{program.description}</span>}
    </>
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} aria-label="Back to preview" className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-muted hover:text-fg">
          <ArrowLeft size={22} />
        </button>
        {isOwner && (
          <button
            type="button"
            onClick={onTogglePublic}
            aria-pressed={program.isPublic}
            className={`min-h-11 flex items-center gap-1.5 text-sm font-medium px-4 rounded-xl transition-colors ${
              program.isPublic ? "bg-accent/10 text-accent hover:bg-accent/20" : "bg-elevated text-muted hover:bg-border"
            }`}
          >
            {program.isPublic ? <Globe size={15} /> : <Lock size={15} />}
            {program.isPublic ? "Public" : "Private"}
          </button>
        )}
      </div>
      {isOwner ? (
        <button type="button" onClick={onEdit} aria-label="Edit program details" className="w-[calc(100%+1.5rem)] flex items-center gap-3 text-left rounded-2xl p-3 -mx-3 hover:bg-elevated/60 transition-colors">
          <span className="flex-1 min-w-0">{facts}</span>
          <ChevronRight size={18} className="text-subtle shrink-0" />
        </button>
      ) : (
        <div>{facts}</div>
      )}
    </div>
  );
}
