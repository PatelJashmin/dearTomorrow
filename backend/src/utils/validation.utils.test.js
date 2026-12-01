import { describe, expect, it } from "vitest";

import { validateDraft, validateId } from "./validation.utils.js";

describe("draft validation", () => {
  it("converts offset timestamps to the same UTC instant", () => {
    const { unlockAt } = validateDraft({ unlockAt: "2028-02-29T18:30+05:30" });
    expect(unlockAt.toISOString()).toBe("2028-02-29T13:00:00.000Z");
  });

  it.each([
    "2027-02-29T12:00:00Z",
    "2028-02-29T24:00:00Z",
    "2028-02-29T12:00:00",
    "2028-02-29",
    "2028-02-29T12:00:00Z\n",
  ])("rejects invalid or ambiguous timestamps such as %j", (unlockAt) => {
    expect(() => validateDraft({ unlockAt })).toThrow(
      expect.objectContaining({
        statusCode: 422,
        errors: [expect.objectContaining({ field: "unlockAt" })],
      }),
    );
  });

  it("rejects write fields outside the draft contract", () => {
    expect(() => validateDraft({ sealedAt: null })).toThrow(
      expect.objectContaining({ statusCode: 422 }),
    );
  });

  it("rejects malformed IDs before constructing a query", () => {
    expect(() => validateId("65bc6f8fe6441241346dbe31\n")).toThrow(
      expect.objectContaining({ statusCode: 400 }),
    );
  });
});
