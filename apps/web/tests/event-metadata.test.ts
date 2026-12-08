import { describe, expect, it } from "vitest";
import {
  formatHeavyRainPercent,
  heavyRainBarWidthPercent,
  parseEventDescription,
} from "../src/lib/event-metadata";

describe("event metadata helpers", () => {
  it("parses a raw-verified manifest description", () => {
    const parsed = parseEventDescription(
      "Radar product nhb_2023_05.npz; UTC 2023-05-26T08:13:03Z; local UTC+7 2023-05-26T15:13:03+07:00; archive start index 3647; time basis raw-verified; measured heavy-rain fraction 0.062763214111.",
    );

    expect(parsed).toEqual({
      radarProduct: "nhb_2023_05.npz",
      archiveStartIndex: 3647,
      timeBasis: "raw-verified",
      isRawVerified: true,
      heavyRainFraction: 0.062763214111,
    });
  });

  it("parses a frame-count-derived manifest description", () => {
    const parsed = parseEventDescription(
      "Radar product nhb_2023_05.npz; UTC 2023-05-27T04:33:03Z; local UTC+7 2023-05-27T11:33:03+07:00; archive start index 3769; time basis derived from frame-count consistency; measured heavy-rain fraction 0.020620981852.",
    );

    expect(parsed.isRawVerified).toBe(false);
    expect(parsed.timeBasis).toBe("derived from frame-count consistency");
    expect(parsed.archiveStartIndex).toBe(3769);
    expect(parsed.heavyRainFraction).toBeCloseTo(0.020620981852, 10);
  });

  it("returns null fields for empty or non-manifest descriptions", () => {
    expect(parseEventDescription(null)).toEqual({
      radarProduct: null,
      archiveStartIndex: null,
      timeBasis: null,
      isRawVerified: false,
      heavyRainFraction: null,
    });
    expect(parseEventDescription("Custom free-text note")).toEqual({
      radarProduct: null,
      archiveStartIndex: null,
      timeBasis: null,
      isRawVerified: false,
      heavyRainFraction: null,
    });
  });

  it("rejects out-of-range heavy-rain fractions", () => {
    const parsed = parseEventDescription(
      "measured heavy-rain fraction 1.5.",
    );
    expect(parsed.heavyRainFraction).toBeNull();
  });

  it("formats heavy-rain fractions with appropriate precision", () => {
    expect(formatHeavyRainPercent(null)).toBe("—");
    expect(formatHeavyRainPercent(-0.1)).toBe("—");
    expect(formatHeavyRainPercent(0)).toBe("0.00%");
    expect(formatHeavyRainPercent(0.000153859456)).toBe("0.015%");
    expect(formatHeavyRainPercent(0.062763214111)).toBe("6.28%");
  });

  it("scales heavy-rain bar widths proportionally to maxFraction", () => {
    expect(heavyRainBarWidthPercent(null, 0.06)).toBe(0);
    expect(heavyRainBarWidthPercent(0, 0.06)).toBe(0);
    expect(heavyRainBarWidthPercent(0.03, 0)).toBe(0);
    expect(heavyRainBarWidthPercent(0.06, 0.06)).toBe(100);
    expect(heavyRainBarWidthPercent(0.03, 0.06)).toBe(50);
    expect(heavyRainBarWidthPercent(0.0001, 0.06)).toBe(4);
  });
});
