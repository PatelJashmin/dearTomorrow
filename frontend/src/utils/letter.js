import { localInputToIso, toLocalInput } from "./date.js";

function formValues(letter = {}) {
  return {
    title: letter.title ?? "",
    message: letter.message ?? "",
    category: letter.category ?? "",
    mood: letter.mood ?? "",
    envelopeColor: letter.envelopeColor ?? "",
    unlockAt: toLocalInput(letter.unlockAt),
  };
}

function unlockTimestamp(value, original) {
  if (!value) return null;
  // Keep the exact saved instant if the user leaves the minute-level input unchanged.
  if (original && value === toLocalInput(original)) return original;
  return localInputToIso(value);
}

function validateSeal(letter, now = Date.now()) {
  const errors = {};
  if (!letter.title?.trim()) errors.title = "Enter a title.";
  if (!letter.message?.trim()) errors.message = "Write a message.";
  if (!letter.category) errors.category = "Select a category.";
  if (!letter.envelopeColor)
    errors.envelopeColor = "Choose an envelope colour.";
  if (!(Date.parse(letter.unlockAt) > now))
    errors.unlockAt = "Choose a future unlock date and time.";
  return errors;
}

function filterLetters(letters, { search, status, category, sort }) {
  const query = search.trim().toLowerCase();
  const results = letters.filter((letter) => {
    const title = letter.title || "Untitled letter";
    return (
      title.toLowerCase().includes(query) &&
      (!status || letter.status === status) &&
      (!category || letter.category === category)
    );
  });
  if (sort === "oldest")
    results.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  if (sort === "unlock") {
    const unlock = (letter) =>
      letter.unlockAt ? Date.parse(letter.unlockAt) : Infinity;
    results.sort((a, b) => unlock(a) - unlock(b) || 0);
  }
  return results;
}

function fieldErrors(error) {
  const fields = {};
  for (const issue of error.errors ?? []) fields[issue.field] = issue.message;
  return fields;
}

export {
  fieldErrors,
  filterLetters,
  formValues,
  unlockTimestamp,
  validateSeal,
};
