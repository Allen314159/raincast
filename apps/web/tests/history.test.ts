import { describe, expect, it } from "vitest";
import {
  formatHistoryDate,
  getCsiAt30,
  summarizeHistoryRuns,
} from "../src/lib/history";

describe("history helpers", () => {
  it("formats a saved run time in UTC", () => {
    expect(formatHistoryDate(new Date("2023-05-26T08:13:00.000Z"))).toBe(
      "26 May 2023, 08:13",
    );
  });

  it("extracts CSI at +30 minutes", () => {
    expect(getCsiAt30([0.4, 0.3, 0.219557, 0.1])).toBe(0.219557);
  });

  it.each([null, undefined, {}, [], [0.4, 0.3], [0.4, 0.3, null], [0.4, 0.3, "0.2"], [0.4, 0.3, Number.NaN]])(
    "returns null for malformed CSI data: %s",
    (value) => {
      expect(getCsiAt30(value)).toBeNull();
    },
  );

  it("summarizes empty runs as nulls without inventing metrics", () => {
    expect(summarizeHistoryRuns([])).toEqual({
      totalRuns: 0,
      latestModelVersion: null,
      medianCsiConvlstm30: null,
      bestCsiConvlstm30: null,
      medianLatencyMs: null,
    });
  });

  it("computes median and best +30 CSI and median latency across valid runs", () => {
    const summary = summarizeHistoryRuns([
      {
        modelVersion: "convlstm-77000",
        latencyMs: 2400,
        csiConvlstm: [0.4, 0.3, 0.2, 0.1, 0.1, 0.1],
        csiPersist: [0.3, 0.2, 0.1, 0.1, 0.1, 0.1],
      },
      {
        modelVersion: "convlstm-77000",
        latencyMs: 2000,
        csiConvlstm: [0.4, 0.3, 0.3, 0.1, 0.1, 0.1],
        csiPersist: [0.3, 0.2, 0.1, 0.1, 0.1, 0.1],
      },
      {
        modelVersion: "convlstm-77000",
        latencyMs: 2200,
        csiConvlstm: [0.4, 0.3, null, 0.1, 0.1, 0.1],
        csiPersist: [0.3, 0.2, null, 0.1, 0.1, 0.1],
      },
    ]);

    expect(summary).toEqual({
      totalRuns: 3,
      latestModelVersion: "convlstm-77000",
      medianCsiConvlstm30: 0.25,
      bestCsiConvlstm30: 0.3,
      medianLatencyMs: 2200,
    });
  });
});
