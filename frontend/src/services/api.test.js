import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createLetter,
  deleteLetter,
  getLetterById,
  getLetters,
  getReflection,
  saveReflection,
  sealLetter,
  updateLetter,
} from "./api.js";

const base = "http://127.0.0.1:3000/api/v1";
const id = "65bc6f8fe6441241346dbe31";
const letter = "/letters/" + id;
const reflection = letter + "/reflection";
const draft = { title: "A letter" };
const content = { content: "A reflection" };
let fetchMock;

beforeEach(() => {
  vi.stubEnv("VITE_API_URL", base + "/");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the Dear Tomorrow API client", () => {
  it.each([
    [() => createLetter(draft), "/letters", "POST", draft, 201],
    [() => getLetters(), "/letters", "GET"],
    [() => getLetterById(id), letter, "GET"],
    [() => updateLetter(id, draft), letter, "PATCH", draft],
    [() => deleteLetter(id), letter, "DELETE"],
    [() => sealLetter(id), letter + "/seal", "PATCH"],
    [() => getReflection(id), reflection, "GET"],
    [() => saveReflection(id, content), reflection, "PUT", content, 201],
  ])(
    "uses the documented path and HTTP method for %s",
    async (call, path, method, body, status = 200) => {
      const serverTime = "2030-06-01T13:00:00.000Z";
      fetchMock.mockResolvedValue(
        new Response(JSON.stringify({ data: null, success: true }), {
          status,
          headers: { "X-Server-Time": serverTime },
        }),
      );
      await expect(call()).resolves.toEqual({ data: null, serverTime });
      expect(fetchMock).toHaveBeenCalledWith(
        base + path,
        expect.objectContaining({
          method,
          body: body === undefined ? undefined : JSON.stringify(body),
        }),
      );
    },
  );

  it("preserves backend field errors and state conflicts", async () => {
    const errors = [{ field: "unlockAt", message: "Choose a future date." }];
    fetchMock.mockResolvedValueOnce(
      Response.json({ errors, message: "Check the fields." }, { status: 422 }),
    );
    fetchMock.mockResolvedValueOnce(
      Response.json(
        { errors: [], message: "Only drafts can be edited." },
        { status: 409 },
      ),
    );
    await expect(sealLetter(id)).rejects.toMatchObject({
      kind: "http",
      statusCode: 422,
      errors,
    });
    await expect(updateLetter(id, draft)).rejects.toMatchObject({
      kind: "http",
      statusCode: 409,
    });
  });

  it("distinguishes network failures from backend responses", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(getLetters()).rejects.toMatchObject({
      kind: "network",
      statusCode: null,
    });
  });

  it.each(["", "http://127.0.0.1:3000"])(
    "reports incorrect configuration %j before fetching",
    async (value) => {
      vi.stubEnv("VITE_API_URL", value);
      await expect(getLetters()).rejects.toMatchObject({
        kind: "configuration",
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("tells the caller when the URL returns HTML instead of an API response", async () => {
    fetchMock.mockResolvedValue(new Response("<html></html>"));
    await expect(getLetters()).rejects.toMatchObject({ kind: "response" });
  });
});
