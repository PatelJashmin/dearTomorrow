import {
  ENVELOPE_COLORS,
  LETTER_CATEGORIES,
  LETTER_MOODS,
  TEXT_LIMITS,
} from "../constants.js";
import { ApiError } from "./apiError.utils.js";

const objectIdPattern = /^[a-f\d]{24}$/i;
const timestampPattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?)(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

function invalidField(field, message) {
  return new ApiError(422, "Check the supplied fields.", [{ field, message }]);
}

function validateId(id) {
  if (typeof id !== "string" || id.length !== 24 || !objectIdPattern.test(id)) {
    throw new ApiError(400, "Invalid letter ID.");
  }
  return id;
}

function validateObject(body, allowedFields) {
  if (body == null || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(422, "Expected a JSON object.");
  }

  const unexpectedFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field),
  );
  if (unexpectedFields.length > 0) {
    throw new ApiError(
      422,
      "Unexpected request fields.",
      unexpectedFields.map((field) => ({
        field,
        message: "This field cannot be set.",
      })),
    );
  }
}

function validateText(field, value, trim = false) {
  if (typeof value !== "string") {
    throw invalidField(field, "Enter text.");
  }

  const text = trim ? value.trim() : value;
  if (text.length > TEXT_LIMITS[field]) {
    throw invalidField(field, `Use at most ${TEXT_LIMITS[field]} characters.`);
  }
  return text;
}

function validateOption(field, value, options) {
  if (!options.includes(value)) {
    throw invalidField(field, `Choose one of ${options.join(", ")}.`);
  }
  return value;
}

function parseUnlockAt(value) {
  const match = typeof value === "string" ? timestampPattern.exec(value) : null;
  if (!match || match[0] !== value) {
    throw invalidField(
      "unlockAt",
      "Enter an ISO 8601 timestamp with a timezone.",
    );
  }

  // JavaScript can normalize invalid calendar dates such as February 30.
  const [, localTime] = match;
  const wallTime = new Date(`${localTime}Z`);
  if (
    Number.isNaN(wallTime.getTime()) ||
    !wallTime.toISOString().startsWith(localTime)
  ) {
    throw invalidField("unlockAt", "Enter a valid date and time.");
  }
  return new Date(value);
}

const draftValidators = {
  title: (value) => validateText("title", value, true),
  message: (value) => validateText("message", value),
  category: (value) => validateOption("category", value, LETTER_CATEGORIES),
  mood: (value) => validateOption("mood", value, LETTER_MOODS),
  envelopeColor: (value) =>
    validateOption("envelopeColor", value, ENVELOPE_COLORS),
  unlockAt: parseUnlockAt,
};

function validateDraft(body, { partial = false } = {}) {
  validateObject(body, Object.keys(draftValidators));
  const fields = Object.entries(body);
  if (partial && fields.length === 0) {
    throw new ApiError(422, "Provide at least one draft field to update.");
  }

  return Object.fromEntries(
    fields.map(([field, value]) => [
      field,
      value === null ? null : draftValidators[field](value),
    ]),
  );
}

function validateReflection(body) {
  validateObject(body, ["content"]);
  const content = validateText("content", body.content, true);
  if (!content) {
    throw invalidField("content", "Enter a nonblank reflection.");
  }
  return content;
}

function validateEmptyBody(body) {
  if (body !== undefined) {
    validateObject(body, []);
  }
}

export {
  invalidField,
  validateDraft,
  validateEmptyBody,
  validateId,
  validateReflection,
};
