"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { requireSignedInUser } from "@/lib/require-user";
import {
  getBuilderProgram, updateProgramDayExercise, updateProgram, toggleProgramPublic,
  getAllExercises, addProgramWeek, addProgramDay, addExerciseToDay, duplicateProgramWeek,
  deleteProgramDayExercise, deleteProgramDay, deleteProgramWeek, moveProgramDayExercise, updateProgramDayType,
} from "@/lib/db";
import type { BuilderProgram, BuilderExercise } from "@/lib/types";
import WeekCard from "@/components/builder/WeekCard";
import ProgramEditorHeader from "@/components/builder/ProgramEditorHeader";
import SlotSheet from "@/components/builder/SlotSheet";
import DaySheet from "@/components/builder/DaySheet";
import WeekSheet from "@/components/builder/WeekSheet";
import ProgramDetailsSheet from "@/components/builder/ProgramDetailsSheet";
import EditorSkeleton from "@/components/builder/EditorSkeleton";
import AddWeekButton from "@/components/builder/AddWeekButton";
import OverlayPresence from "@/components/widgets/OverlayPresence";
import type { ExerciseInfo, SlotChanges } from "@/components/builder/constants";
import {
  addSlot, applySlotChanges, moveSlot, removeDay, removeSlot, removeWeek, setDayType, slotPlace,
} from "@/components/builder/program-edits";
import SaveErrorAlert from "@/components/widgets/SaveErrorAlert";
import { useSaveError } from "@/hooks/useSaveError";
import { lastWeek, nextDayIndex } from "@/lib/program-structure";
import { canEditProgram } from "@/lib/program-access";
import { programHref } from "@/lib/program-routes";

export default function ProgramEditorPageWrapper() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <ProgramEditorPage />
    </Suspense>
  );
}

/** Which sheet is open. Sheets hold ids, so they always show the latest copy of what they edit. */
type Sheet =
  | { kind: "add-slot"; pdId: string }
  | { kind: "slot"; pdeId: string }
  | { kind: "add-day"; week: number }
  | { kind: "day"; pdId: string }
  | { kind: "week"; week: number }
  | { kind: "details" };

function ProgramEditorPage() {
  const { programId } = useParams<{ programId: string }>();
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [program, setProgram] = useState<BuilderProgram | null>(null);
  const [allExercises, setAllExercises] = useState<ExerciseInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const saveError = useSaveError();
  const { attempt } = saveError;
  const close = () => setSheet(null);
  const edit = (change: (p: BuilderProgram) => BuilderProgram) => setProgram((p) => (p ? change(p) : p));

  const load = useCallback(async () => {
    const user = await requireSignedInUser(router);
    if (!user) return;
    setUserId(user.id);
    try {
      const [data, exercises] = await Promise.all([getBuilderProgram(programId), getAllExercises()]);
      setProgram(data);
      setAllExercises(exercises);
    } catch (error) {
      console.error(error);
      setLoadFailed(true);
    }
    setLoading(false);
  }, [programId, router]);

  useEffect(() => { async function run() { await load(); } void run(); }, [load]);

  const isOwner = !!program && canEditProgram(program, userId);

  // Editing is for those who can edit; everyone else gets the preview.
  const loadedWithoutEditRights = !loading && !!program && !isOwner;
  useEffect(() => {
    if (loadedWithoutEditRights) router.replace(programHref(programId));
  }, [loadedWithoutEditRights, programId, router]);

  const expand = (week: number) => setExpandedWeeks((prev) => new Set([...prev, week]));
  function toggleWeek(week: number) {
    setExpandedWeeks((prev) => {
      const next = new Set(prev);
      if (next.has(week)) { next.delete(week); } else { next.add(week); }
      return next;
    });
  }

  // ── Program and weeks ───────────────────────────────────────────────────────

  async function handleTogglePublic() {
    if (!program) return;
    const next = !program.isPublic;
    edit((p) => ({ ...p, isPublic: next }));
    const ok = await attempt(() => toggleProgramPublic(program.id, next), "Couldn't change who can see this program. Try again.");
    if (!ok) edit((p) => ({ ...p, isPublic: !next }));
  }

  async function handleSaveDetails(fields: { name: string; description: string; category: string }) {
    if (!program) return;
    if (!(await attempt(() => updateProgram(program.id, fields), "Couldn't save the program details. Try again."))) return;
    edit((p) => ({ ...p, ...fields }));
    close();
  }

  async function handleAddWeek() {
    if (!program) return;
    const newTotal = program.totalWeeks + 1;
    if (!(await attempt(() => addProgramWeek(program.id, newTotal), "Couldn't add a week. Try again."))) return;
    edit((p) => ({ ...p, totalWeeks: newTotal }));
    expand(newTotal);
  }

  async function handleDuplicateWeek(week: number) {
    if (!program) return;
    const targetWeek = lastWeek(program) + 1;
    let newDays: BuilderProgram["days"] = [];
    const ok = await attempt(async () => {
      newDays = await duplicateProgramWeek(program.id, week, targetWeek, targetWeek);
    }, "Couldn't copy the week. Try again.");
    if (!ok) return;
    edit((p) => ({ ...p, totalWeeks: targetWeek, days: [...p.days, ...newDays] }));
    expand(targetWeek);
    close();
  }

  async function handleDeleteWeek(week: number) {
    if (!program) return;
    if (!(await attempt(() => deleteProgramWeek(program.id, week), "Couldn't delete the week. Try again."))) return;
    edit((p) => removeWeek(p, week));
    close();
  }

  // ── Days ────────────────────────────────────────────────────────────────────

  async function handleAddDay(week: number, dayType: string) {
    if (!program) return;
    let newDay: BuilderProgram["days"][number] | null = null;
    const ok = await attempt(async () => {
      newDay = await addProgramDay(program.id, week, nextDayIndex(program.days, week), dayType);
    }, "Couldn't add the day. Try again.");
    if (!ok || !newDay) return;
    const added: BuilderProgram["days"][number] = newDay;
    edit((p) => ({ ...p, days: [...p.days, added] }));
    close();
  }

  async function handleChangeDayType(pdId: string, dayType: string) {
    if (!(await attempt(() => updateProgramDayType(pdId, dayType), "Couldn't change the day. Try again."))) return;
    edit((p) => setDayType(p, pdId, dayType));
    close();
  }

  async function handleDeleteDay(pdId: string) {
    if (!(await attempt(() => deleteProgramDay(pdId), "Couldn't delete the day. Try again."))) return;
    edit((p) => removeDay(p, pdId));
    close();
  }

  // ── Exercises ───────────────────────────────────────────────────────────────

  /** Adds the exercise, then shows its settings in the same sheet. */
  async function handleAddSlot(pdId: string, exerciseId: string) {
    const day = program?.days.find((d) => d.pdId === pdId);
    const info = allExercises.find((e) => e.id === exerciseId);
    if (!day || !info) return;
    let created: BuilderExercise | null = null;
    const ok = await attempt(async () => {
      created = await addExerciseToDay(pdId, exerciseId, info.name, info.warmupProtocol, day.exercises.length);
    }, "Couldn't add the exercise. Try again.");
    if (!ok || !created) return;
    const slot: BuilderExercise = created;
    edit((p) => addSlot(p, pdId, slot));
    setSheet({ kind: "slot", pdeId: slot.pdeId });
  }

  async function handleSaveSlot(pdeId: string, changes: SlotChanges) {
    const { exerciseId, setRepRanges, lastSetCount, lastSetTarget, earlySetRpe, lastSetRpe, alternateIds } = changes;
    const ok = await attempt(() => updateProgramDayExercise(pdeId, {
      exerciseId, sets: { setRepRanges, lastSetCount }, lastSetTarget, earlySetRpe, lastSetRpe, alternateIds,
    }), "Couldn't save the exercise. Try again.");
    if (!ok) return;
    edit((p) => applySlotChanges(p, pdeId, changes, allExercises));
    close();
  }

  async function handleMoveSlot(pdeId: string, toIndex: number) {
    if (!(await attempt(() => moveProgramDayExercise(pdeId, toIndex), "Couldn't move the exercise. Try again."))) return;
    edit((p) => moveSlot(p, pdeId, toIndex));
  }

  async function handleRemoveSlot(pdeId: string) {
    if (!(await attempt(() => deleteProgramDayExercise(pdeId), "Couldn't remove the exercise. Try again."))) return;
    edit((p) => removeSlot(p, pdeId));
    close();
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) return <EditorSkeleton />;
  if (loadFailed) {
    return <div className="max-w-2xl mx-auto p-4 md:p-8 text-center text-subtle py-16">Couldn&apos;t load this program. Check your connection and try again.</div>;
  }
  if (!program) return <div className="max-w-2xl mx-auto p-4 md:p-8 text-center text-subtle py-16">Program not found.</div>;
  if (!isOwner) return <EditorSkeleton />; // on its way to the preview

  const maxWeek = lastWeek(program);
  const weeks = maxWeek > 0 ? Array.from({ length: maxWeek }, (_, i) => i + 1) : [];
  const daysOf = (week: number) => program.days.filter((d) => d.week === week).sort((a, b) => a.dayIndex - b.dayIndex);
  const slot = sheet?.kind === "slot" ? slotPlace(program, sheet.pdeId) : null;
  const day = sheet?.kind === "day" ? program.days.find((d) => d.pdId === sheet.pdId) : undefined;

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 md:p-8 pb-16 space-y-5">
      <ProgramEditorHeader
        program={program}
        isOwner={isOwner}
        onBack={() => router.push(programHref(program.id))}
        onEdit={() => setSheet({ kind: "details" })}
        onTogglePublic={handleTogglePublic}
      />

      {/* Pinned above any open sheet, so a failed save is never hidden behind it. */}
      {saveError.message && (
        <div className="fixed inset-x-0 top-0 z-[60] px-3 pt-[max(0.75rem,env(safe-area-inset-top))] max-w-2xl mx-auto">
          <SaveErrorAlert message={saveError.message} onDismiss={saveError.clear} />
        </div>
      )}

      <div className="space-y-3">
        {weeks.map((week) => (
          <WeekCard
            key={week}
            week={week}
            days={daysOf(week)}
            expanded={expandedWeeks.has(week)}
            isOwner={isOwner}
            onToggle={() => toggleWeek(week)}
            onWeekActions={() => setSheet({ kind: "week", week })}
            onDayActions={(d) => setSheet({ kind: "day", pdId: d.pdId })}
            onEditExercise={(ex) => setSheet({ kind: "slot", pdeId: ex.pdeId })}
            onAddExercise={(pdId) => setSheet({ kind: "add-slot", pdId })}
            onAddDay={() => setSheet({ kind: "add-day", week })}
          />
        ))}
        <AddWeekButton onAdd={handleAddWeek} />
      </div>

      {/* One presence for the exercise sheet, so adding flows into its settings without closing. */}
      <OverlayPresence>
        {sheet?.kind === "add-slot" ? (
          <SlotSheet target={{ kind: "add", pdId: sheet.pdId }} allExercises={allExercises} onAdd={handleAddSlot}
            onSave={handleSaveSlot} onRemove={handleRemoveSlot} onMove={handleMoveSlot} onClose={close} />
        ) : slot ? (
          <SlotSheet target={{ kind: "edit", ...slot }} allExercises={allExercises} onAdd={handleAddSlot}
            onSave={handleSaveSlot} onRemove={handleRemoveSlot} onMove={handleMoveSlot} onClose={close} />
        ) : null}
      </OverlayPresence>
      <OverlayPresence>
        {sheet?.kind === "add-day" ? (
          <DaySheet target={{ kind: "add", week: sheet.week }} onAdd={handleAddDay} onChangeType={handleChangeDayType} onDelete={handleDeleteDay} onClose={close} />
        ) : day ? (
          <DaySheet target={{ kind: "edit", day }} onAdd={handleAddDay} onChangeType={handleChangeDayType} onDelete={handleDeleteDay} onClose={close} />
        ) : null}
      </OverlayPresence>
      <OverlayPresence>
        {sheet?.kind === "week" && (
          <WeekSheet week={sheet.week} dayCount={daysOf(sheet.week).length} duplicateTargetWeek={maxWeek + 1}
            onDuplicate={() => handleDuplicateWeek(sheet.week)} onDelete={() => handleDeleteWeek(sheet.week)} onClose={close} />
        )}
      </OverlayPresence>
      <OverlayPresence>
        {sheet?.kind === "details" && <ProgramDetailsSheet program={program} onSave={handleSaveDetails} onClose={close} />}
      </OverlayPresence>
    </div>
  );
}
