import { describe, it, expect } from "vitest";
import { exerciseProgressHref, progressHref } from "@/lib/progress-routes";

describe("progress routes", () => {
  it("keeps defaults out of the address", () => {
    expect(progressHref()).toBe("/progress");
    expect(progressHref({ tab: "exercise", group: "" })).toBe("/progress");
  });

  it("carries the tab and muscle group", () => {
    expect(progressHref({ group: "chest" })).toBe("/progress?group=chest");
    expect(progressHref({ tab: "volume", group: "back" })).toBe("/progress?tab=volume&group=back");
  });

  it("links an exercise's progress, escaping its id", () => {
    expect(exerciseProgressHref("custom-a/b")).toBe("/progress/exercises/custom-a%2Fb");
  });
});
