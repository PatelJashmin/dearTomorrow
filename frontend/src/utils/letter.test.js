import { describe, expect, it } from "vitest";

import { localInputToIso, toLocalInput } from "./date.js";
import {
  filterLetters,
  formValues,
  unlockTimestamp,
  validateSeal,
} from "./letter.js";

describe("letter form dates", () => {
  it("interprets the selected datetime in the local timezone", () => {
    const value = "2030-06-15T19:15";
    expect(localInputToIso(value)).toBe(
      new Date(2030, 5, 15, 19, 15).toISOString(),
    );
    expect(toLocalInput(localInputToIso(value))).toBe(value);
  });

  it("rejects an impossible date instead of silently shifting the day", () => {
    expect(localInputToIso("2030-02-30T09:00")).toBeNull();
  });

  it("retains stored seconds and milliseconds when the unlock field is untouched", () => {
    const original = "2030-06-15T19:15:32.100Z";
    const values = formValues({ unlockAt: original });
    expect(unlockTimestamp(values.unlockAt, original)).toBe(original);
    expect(unlockTimestamp("", original)).toBeNull();
  });
});

describe("sealing validation", () => {
  const now = Date.parse("2030-06-15T19:15:00.000Z");
  const letter = {
    title: "My letter",
    message: "Dear me",
    category: "personal",
    envelopeColor: "sage",
  };

  it("allows a valid future date without a mood", () => {
    expect(
      validateSeal(
        { ...letter, unlockAt: new Date(now + 1).toISOString() },
        now,
      ),
    ).toEqual({});
  });

  it("requires content, a category, a colour and a strictly future date", () => {
    expect(
      Object.keys(validateSeal({ title: " ", message: "\n" }, now)),
    ).toEqual(["title", "message", "category", "envelopeColor", "unlockAt"]);
    expect(
      validateSeal({ ...letter, unlockAt: new Date(now).toISOString() }, now),
    ).toHaveProperty("unlockAt");
    expect(
      validateSeal(
        { ...letter, unlockAt: new Date(now - 1).toISOString() },
        now,
      ),
    ).toHaveProperty("unlockAt");
  });
});

describe("vault filtering", () => {
  const letters = [
    {
      id: "new",
      title: "Trip Notes",
      status: "draft",
      category: "memories",
      createdAt: "2030-06-15",
    },
    {
      id: "sealed",
      title: "Trip plans",
      status: "sealed",
      category: "goals",
      createdAt: "2030-06-14",
      unlockAt: "2031-06-15",
    },
    {
      id: "untitled",
      title: "",
      status: "draft",
      category: "memories",
      createdAt: "2030-06-13",
    },
  ];
  const filters = { search: "", status: "", category: "", sort: "newest" };

  it("combines case-insensitive search with category and status", () => {
    expect(
      filterLetters(letters, {
        ...filters,
        search: " TRIP ",
        category: "memories",
        status: "draft",
      }),
    ).toEqual([letters[0]]);
    expect(filterLetters(letters, { ...filters, search: "untitled" })).toEqual([
      letters[2],
    ]);
    expect(filterLetters(letters, { ...filters, search: "missing" })).toEqual(
      [],
    );
  });

  it("keeps letters without dates last when sorting by unlock time", () => {
    expect(filterLetters(letters, { ...filters, sort: "unlock" })).toEqual([
      letters[1],
      letters[0],
      letters[2],
    ]);
    expect(filterLetters(letters, { ...filters, sort: "oldest" })).toEqual(
      [...letters].reverse(),
    );
    expect(filterLetters(letters, filters)).toEqual(letters);
  });
});
