import { describe, expect, it } from "vitest";

import { countdownParts, secondsRemaining } from "./countdown.js";

describe("server-anchored countdown", () => {
  const serverTime = "2030-06-15T19:15:00.000Z";
  const unlockAt = "2030-06-15T19:15:03.000Z";

  it("recalculates from elapsed time even when ticks were skipped", () => {
    expect(secondsRemaining(unlockAt, serverTime, 0)).toBe(3);
    expect(secondsRemaining(unlockAt, serverTime, 2_900)).toBe(1);
  });

  it("stops at zero and falls back to an API check without a server timestamp", () => {
    expect(secondsRemaining(unlockAt, serverTime, 3_000)).toBe(0);
    expect(secondsRemaining(unlockAt, serverTime, 90_000)).toBe(0);
    expect(secondsRemaining(unlockAt, null, 0)).toBeNull();
  });

  it("splits seconds into readable units", () => {
    expect(countdownParts(90_061)).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    });
  });
});
