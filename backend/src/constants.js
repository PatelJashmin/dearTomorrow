const LETTER_STATUS = Object.freeze({
  DRAFT: "draft",
  SEALED: "sealed",
  UNLOCKED: "unlocked",
});

const LETTER_CATEGORIES = [
  "personal",
  "goals",
  "memories",
  "predictions",
  "gratitude",
  "other",
];

const LETTER_MOODS = [
  "happy",
  "hopeful",
  "excited",
  "anxious",
  "sad",
  "calm",
  "uncertain",
];

const ENVELOPE_COLORS = ["cream", "blush", "sage", "sky", "lavender"];
const TEXT_LIMITS = { title: 120, message: 20_000, content: 10_000 };

export {
  ENVELOPE_COLORS,
  LETTER_CATEGORIES,
  LETTER_MOODS,
  LETTER_STATUS,
  TEXT_LIMITS,
};
