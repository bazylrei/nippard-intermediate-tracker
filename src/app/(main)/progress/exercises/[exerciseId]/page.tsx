"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { requireSignedInUser } from "@/lib/require-user";
import { getCompletedWorkoutSets } from "@/lib/db";
import { bestWorkout, progressByExercise, type ExerciseWorkout } from "@/lib/exercise-progress";
import { muscleGroupLabel } from "@/lib/exercise-form";
import { progressHref } from "@/lib/progress-routes";
import { useExerciseCatalog } from "@/hooks/useExerciseCatalog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { useElementWidth } from "@/hooks/useElementWidth";
import FullScreenMessage from "@/components/widgets/FullScreenMessage";
import BackLink from "@/components/widgets/BackLink";
import SectionHeading from "@/components/widgets/SectionHeading";
import ExerciseStats from "@/components/progress/ExerciseStats";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import ExerciseWorkoutRow from "@/components/progress/ExerciseWorkoutRow";

/** useParams needs a Suspense boundary to prerender. */
export default function ExerciseProgressPage() {
  return (
    <Suspense fallback={<FullScreenMessage message="Loading…" />}>
      <ExerciseProgressContent />
    </Suspense>
  );
}

function ExerciseProgressContent() {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const router = useRouter();
  const { nameOf, muscleGroupOf } = useExerciseCatalog();
  const unit = useWeightUnit();
  /** Oldest first; null while loading. */
  const [workouts, setWorkouts] = useState<ExerciseWorkout[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [chartRef, chartWidth] = useElementWidth<HTMLDivElement>(workouts !== null);

  useEffect(() => {
    async function load() {
      const user = await requireSignedInUser(router);
      if (!user) return;
      try {
        const sessions = await getCompletedWorkoutSets(user.id);
        setWorkouts(progressByExercise(sessions).find((p) => p.exerciseId === exerciseId)?.workouts ?? []);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    }
    void load();
  }, [exerciseId, router]);

  if (failed) return <FullScreenMessage message="Couldn't load this exercise's workouts. Check your connection and try again." />;
  if (!workouts) return <FullScreenMessage message="Loading…" />;

  const group = muscleGroupOf(exerciseId);
  const best = bestWorkout(workouts);

  return (
    <div className="main-min-viewport max-w-lg md:max-w-2xl mx-auto flex flex-col p-4 md:p-8 gap-4">
      <header className="flex items-center gap-2 pt-2">
        <BackLink href={progressHref({ group })} label="Back to Progress" />
        <div className="min-w-0">
          <h1 className="font-display font-bold text-xl text-fg leading-tight truncate">{nameOf(exerciseId)}</h1>
          {group && <p className="text-xs text-muted">{muscleGroupLabel(group)}</p>}
        </div>
      </header>

      {!best ? (
        <p className="text-center py-16 text-sm text-subtle">You haven&apos;t done this exercise in a finished workout yet.</p>
      ) : (
        <>
          <ExerciseStats count={workouts.length} best={best} unit={unit} />
          <div ref={chartRef}>
            <ExerciseProgressChart workouts={workouts} unit={unit} width={chartWidth} />
          </div>
          <section className="space-y-2">
            <SectionHeading className="px-1">History</SectionHeading>
            <div className="space-y-2">
              {[...workouts].reverse().map((w) => <ExerciseWorkoutRow key={w.sessionId} workout={w} unit={unit} />)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
