export const PROGRESS_PATH = "/progress";

export type ProgressTab = "exercise" | "volume";

/** Progress on a tab, the exercise list narrowed to a muscle group; defaults stay out of the address. */
export function progressHref({ tab = "exercise", group = "" }: { tab?: ProgressTab; group?: string } = {}): string {
  const params = new URLSearchParams();
  if (tab !== "exercise") params.set("tab", tab);
  if (group) params.set("group", group);
  const query = params.toString();
  return query ? `${PROGRESS_PATH}?${query}` : PROGRESS_PATH;
}

/** One exercise's progress: its chart and every workout it was done in. */
export function exerciseProgressHref(exerciseId: string): string {
  return `${PROGRESS_PATH}/exercises/${encodeURIComponent(exerciseId)}`;
}
