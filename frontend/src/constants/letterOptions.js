const CATEGORIES = [
  "personal",
  "goals",
  "memories",
  "predictions",
  "gratitude",
  "other",
];
const MOODS = [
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
const STATUS_LABELS = {
  draft: "Draft",
  sealed: "Sealed",
  unlocked: "Unlocked",
};

export { CATEGORIES, ENVELOPE_COLORS, MOODS, STATUS_LABELS, TEXT_LIMITS };
