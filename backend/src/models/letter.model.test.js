import { describe, expect, it } from "vitest";

import { Letter } from "./letter.model.js";

const sealedAt = new Date("2030-01-01T12:00:00.000Z");
const completedLetter = {
  title: "Graduation day",
  message: "Dear future me,\nHere is what I hope to remember.",
  category: "goals",
  envelopeColor: "sage",
  unlockAt: new Date("2030-06-01T12:00:00.000Z"),
  sealedAt,
};

describe("Letter schema", () => {
  it("accepts a draft with missing fields and an elapsed unlock date", async () => {
    const draft = new Letter({
      unlockAt: new Date("2000-01-01T00:00:00.000Z"),
    });

    await expect(draft.validate()).resolves.toBeUndefined();
    expect(draft.sealedAt).toBeNull();
    expect(draft.message).toBeNull();
  });

  it("requires all sealing fields except mood", async () => {
    await expect(
      new Letter(completedLetter).validate(),
    ).resolves.toBeUndefined();

    const incompleteLetter = new Letter({ sealedAt });
    await expect(incompleteLetter.validate()).rejects.toMatchObject({
      errors: {
        title: expect.any(Error),
        message: expect.any(Error),
        category: expect.any(Error),
        envelopeColor: expect.any(Error),
        unlockAt: expect.any(Error),
      },
    });
  });

  it("rejects whitespace-only messages and unlock dates at sealing time", async () => {
    const invalidLetter = new Letter({
      ...completedLetter,
      message: " \n\t ",
      unlockAt: sealedAt,
    });

    await expect(invalidLetter.validate()).rejects.toMatchObject({
      errors: { message: expect.any(Error), unlockAt: expect.any(Error) },
    });
  });

  it("keeps the original message formatting and excludes it from default queries", () => {
    expect(new Letter(completedLetter).message).toBe(completedLetter.message);
    expect(Letter.schema.path("message").options.select).toBe(false);
  });
});
