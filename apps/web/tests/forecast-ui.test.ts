import { describe, expect, it } from "vitest";
import {
  buildChartPath,
  buildChartPoints,
  compareMetricModels,
  formatMetric,
  forecastErrorMessage,
} from "../src/lib/forecast-ui";

describe("forecast UI helpers", () => {
  it("formats null metrics as an em dash", () => {
    expect(formatMetric(null)).toBe("—");
  });

  it("formats numeric metrics to three decimals", () => {
    expect(formatMetric(0.375046)).toBe("0.375");
  });

  it("compares CSI, POD, FAR, and BIAS with domain-correct direction", () => {
    expect(compareMetricModels("csi", 0.47, 0.397)).toMatchObject({
      deltaLabel: "+0.073",
      winner: "convlstm",
    });
    expect(compareMetricModels("csi", 0.197, 0.215)).toMatchObject({
      deltaLabel: "−0.018",
      winner: "persistence",
    });
    expect(compareMetricModels("pod", 0.66, 0.51)).toMatchObject({
      deltaLabel: "+0.150",
      winner: "convlstm",
    });
    expect(compareMetricModels("far", 0.55, 0.6)).toMatchObject({
      deltaLabel: "−0.050",
      winner: "convlstm",
    });
    // BIAS closer to 1.0 wins: |1.065 - 1| = 0.065 < |0.800 - 1| = 0.200
    expect(compareMetricModels("bias", 1.065, 0.8)).toMatchObject({
      deltaLabel: "+0.265",
      winner: "convlstm",
    });
    expect(compareMetricModels("bias", 2.438, 1.003)).toMatchObject({
      deltaLabel: "+1.435",
      winner: "persistence",
    });
    expect(compareMetricModels("csi", 0.25, 0.25)).toEqual({
      delta: 0,
      deltaLabel: "0.000",
      winner: "tie",
    });
    expect(compareMetricModels("csi", null, 0.2)).toEqual({
      delta: null,
      deltaLabel: "—",
      winner: null,
    });
  });

  it("clamps out-of-range chart values", () => {
    const points = buildChartPoints([-1, 0.5, 2]);
    expect(points[0].y).toBe(204);
    expect(points[1].y).toBe(120);
    expect(points[2].y).toBe(36);
  });

  it("leaves null chart points without a y coordinate", () => {
    expect(buildChartPoints([0.5, null])[1].y).toBeNull();
  });

  it("breaks chart paths at null values", () => {
    const points = buildChartPoints([0.2, null, 0.8]);
    expect(buildChartPath(points)).toMatch(/^M .* .* M .* .*$/);
  });

  it.each([
    [404, "This event could not be found."],
    [502, "The inference service returned an invalid response."],
    [503, "The inference service is unavailable."],
    [504, "The inference service timed out."],
    [500, "The forecast could not be generated. Please try again."],
  ])("maps status %s to a human message", (status, message) => {
    expect(forecastErrorMessage(status)).toBe(message);
  });
});
