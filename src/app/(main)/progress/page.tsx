"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { requireSignedInUser } from "@/lib/require-user";
import { getCompletedWorkoutSets, getWeeklyVolume, logBodyWeight } from "@/lib/db";
import { localYmd } from "@/lib/dates";
import { progressByExercise, type ExerciseProgress } from "@/lib/exercise-progress";
import { progressHref } from "@/lib/progress-routes";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { useElementWidth } from "@/hooks/useElementWidth";
import { useStartNextWorkout } from "@/hooks/useStartNextWorkout";
import { useProgramContext } from "@/context/ProgramContext";
import FullScreenMessage from "@/components/widgets/FullScreenMessage";
import ExerciseTab from "@/components/progress/ExerciseTab";
import VolumeTab from "@/components/progress/VolumeTab";
import ProgressEmptyState from "@/components/progress/ProgressEmptyState";
import ProgressTabBar, { isProgressTab, type ProgressTab } from "@/components/progress/ProgressTabBar";
import type { WeeklyVolume } from "@/lib/volume";

export default function ProgressPage() {
  return (
    <Suspense>
      <ProgressContent />
    </Suspense>
  );
}

function ProgressContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { nameOf, muscleGroupOf } = useExerciseCatalog();
  const unit = useWeightUnit();
  const { programId, ready: programReady } = useProgramContext();
  const startNextWorkout = useStartNextWorkout();
  // The tab and muscle group live in the address, so a reload, Back, or coming back from an exercise keeps them.
  const tabParam = searchParams.get("tab");
  const tab: ProgressTab = isProgressTab(tabParam) ? tabParam : "exercise";
  const group = searchParams.get("group") ?? "";
  const go = (next: { tab?: ProgressTab; group?: string }) => router.replace(progressHref({ tab, group, ...next }), { scroll: false });
  const [userId, setUserId] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState<ExerciseProgress[]>([]);
  const [volume, setVolume] = useState<WeeklyVolume>({ weeks: [], missingBodyWeight: false });
  const [chartContainerRef, chartWidth] = useElementWidth<HTMLDivElement>(status === "ready");

  useEffect(() => {
    async function init() {
      const user = await requireSignedInUser(router);
      if (!user) return;
      setUserId(user.id);
      try {
        const [sessions, weekly] = await Promise.all([getCompletedWorkoutSets(user.id), getWeeklyVolume(user.id)]);
        setProgress(progressByExercise(sessions));
        setVolume(weekly);
        setStatus("ready");
      } catch (error) {
        console.error(error);
        setStatus("error");
      }
    }
    void init();
  }, [router]);

  /** From the volume tab's call to action: rejects on failure so the form can show it. */
  async function logWeightAndRefresh(weightKg: number) {
    if (!userId) return;
    await logBodyWeight(userId, localYmd(new Date()), weightKg);
    setVolume(await getWeeklyVolume(userId));
  }

  if (status === "loading") return <FullScreenMessage message="Loading progress…" />;
  if (status === "error") return <FullScreenMessage message="Couldn't load your progress. Check your connection and try again." />;
  // Nothing logged yet: no charts to show, so point the way to a first workout.
  const isEmpty = progress.length === 0 && volume.weeks.length === 0;

  return (
    <div className="main-viewport max-w-lg md:max-w-3xl mx-auto flex flex-col">
      <div className="flex items-center px-4 pt-4 pb-3 border-b border-border">
        <h1 className="font-display font-bold text-xl tracking-wide text-fg">Progress</h1>
      </div>

      {!isEmpty && <ProgressTabBar tab={tab} onSelect={(t) => go({ tab: t })} />}

      <div ref={chartContainerRef} className="flex-1 min-h-0 overflow-y-auto px-4 pt-4 pb-above-raised-tab">
        {isEmpty && <ProgressEmptyState hasProgram={!programReady || !!programId} onStartWorkout={() => void startNextWorkout()} />}
        {!isEmpty && tab === "exercise" && (
          <ExerciseTab
            progress={progress}
            nameOf={nameOf}
            muscleGroupOf={muscleGroupOf}
            unit={unit}
            group={group}
            onGroupChange={(g) => go({ group: g })}
          />
        )}
        {!isEmpty && tab === "volume" && <VolumeTab volume={volume} unit={unit} chartWidth={chartWidth} onLogBodyWeight={logWeightAndRefresh} />}
      </div>
    </div>
  );
}
