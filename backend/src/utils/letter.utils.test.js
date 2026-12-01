import { describe, expect, it } from "vitest";

import { getLetterStatus, serializeLetterDetail } from "./letter.utils.js";

const unlockAt = new Date("2030-06-01T12:00:00.000Z");
const letter = {
  _id: "65bc6f8fe6441241346dbe31",
  sealedAt: new Date("2030-01-01T12:00:00.000Z"),
  unlockAt,
  message: "Private letter",
  mood: "hopeful",
};

describe("letter status and access", () => {
  it("unlocks at the exact timestamp and exposes the readable fields", () => {
    expect(getLetterStatus(letter, new Date(unlockAt.getTime() - 1))).toBe(
      "sealed",
    );
    expect(getLetterStatus(letter, unlockAt)).toBe("unlocked");
    expect(getLetterStatus(letter, new Date(unlockAt.getTime() + 1))).toBe(
      "unlocked",
    );
    expect(serializeLetterDetail(letter, unlockAt)).toMatchObject({
      status: "unlocked",
      message: letter.message,
      mood: letter.mood,
    });
  });

  it("excludes the message and mood from sealed detail even when they were selected", () => {
    const detail = serializeLetterDetail(letter, letter.sealedAt);
    expect(detail.status).toBe("sealed");
    expect(detail).not.toHaveProperty("message");
    expect(detail).not.toHaveProperty("mood");
  });

  it("keeps a sealed letter locked if its unlock date is missing", () => {
    expect(getLetterStatus({ ...letter, unlockAt: null }, unlockAt)).toBe(
      "sealed",
    );
  });

  it("keeps a draft editable after its selected unlock time", () => {
    expect(getLetterStatus({ ...letter, sealedAt: null }, unlockAt)).toBe(
      "draft",
    );
  });
});
