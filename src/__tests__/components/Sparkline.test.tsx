import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Sparkline from "@/components/progress/Sparkline";

describe("Sparkline", () => {
  it("draws a line through every value, rising values going up, ending on a dot", () => {
    render(<Sparkline values={[100, 105, 110]} label="Bench trend" />);
    const svg = screen.getByRole("img", { name: "Bench trend" });
    const points = svg.querySelector("polyline")!.getAttribute("points")!.split(" ").map((p) => p.split(",").map(Number));
    expect(points).toHaveLength(3);
    expect(points[0][1]).toBeGreaterThan(points[2][1]); // SVG y grows downwards
    expect(screen.getByTestId("sparkline-end")).toHaveAttribute("x1", String(points[2][0]));
  });

  it("shows a single workout as a dot, and nothing for none", () => {
    const { container, unmount } = render(<Sparkline values={[100]} label="One" />);
    expect(container.querySelector("polyline")).toBeNull();
    expect(container.querySelector("[data-testid=sparkline-end]")).not.toBeNull();
    unmount();
    expect(render(<Sparkline values={[]} label="None" />).container.querySelector("svg")).toBeNull();
  });

  it("keeps a flat line inside its box", () => {
    const { container } = render(<Sparkline values={[50, 50]} label="Flat" />);
    const ys = container.querySelector("polyline")!.getAttribute("points")!.split(" ").map((p) => Number(p.split(",")[1]));
    for (const y of ys) expect(y).toBeGreaterThanOrEqual(0);
    for (const y of ys) expect(y).toBeLessThanOrEqual(32);
  });
});
