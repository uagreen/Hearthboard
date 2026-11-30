import { describe, expect, it } from "vitest";

import { summarizeStatistics, summarizeStatisticsResponse } from "./floppy-utils";

describe("widgets/floppy/floppy-utils", () => {
  it("reduces the statistics payload to counts and hours", () => {
    const result = summarizeStatistics({
      building: false,
      statistics: {
        media_count: { total: 10, movie: 4, tv: 3, game: 1, music: 2 },
        minutes_per_media_type: { movie: 120, tv: 60, game: 30 },
        activity_data: [{ big: "payload" }],
      },
    });

    expect(result).toEqual({
      building: false,
      total: 10,
      movie: 4,
      tv: 3,
      anime: undefined,
      game: 1,
      book: undefined,
      hours: 3.5,
    });
  });

  it("ignores non-numeric minutes", () => {
    const result = summarizeStatistics({ statistics: { minutes_per_media_type: { movie: 60, tv: null } } });
    expect(result.hours).toBe(1);
  });

  it("flags statistics that are still being built", () => {
    expect(summarizeStatistics({ building: true, statistics: {} }).building).toBe(true);
  });

  it("returns only the building flag when the payload is empty", () => {
    expect(summarizeStatistics(undefined)).toEqual({ building: false });
  });

  it("reads the raw response body (a Buffer) as well as a parsed object", () => {
    const payload = { building: false, statistics: { media_count: { total: 2, tv: 2 } } };

    const fromBuffer = summarizeStatisticsResponse(Buffer.from(JSON.stringify(payload)));
    const fromObject = summarizeStatisticsResponse(payload);

    expect(fromBuffer.total).toBe(2);
    expect(fromBuffer.tv).toBe(2);
    expect(fromObject).toEqual(fromBuffer);
  });

  it("does not throw on a body that is not JSON", () => {
    expect(summarizeStatisticsResponse(Buffer.from("<html>"))).toEqual({ building: false });
  });
});
