import { LETTER_STATUS } from "../constants.js";

function getLetterStatus(letter, now) {
  if (letter.sealedAt == null) {
    return LETTER_STATUS.DRAFT;
  }

  if (letter.unlockAt instanceof Date && letter.unlockAt <= now) {
    return LETTER_STATUS.UNLOCKED;
  }

  return LETTER_STATUS.SEALED;
}

function serializeLetterSummary(letter, now) {
  return {
    id: letter._id.toString(),
    title: letter.title ?? null,
    category: letter.category ?? null,
    envelopeColor: letter.envelopeColor ?? null,
    createdAt: letter.createdAt,
    updatedAt: letter.updatedAt,
    unlockAt: letter.unlockAt ?? null,
    sealedAt: letter.sealedAt ?? null,
    status: getLetterStatus(letter, now),
  };
}

function serializeLetterDetail(letter, now) {
  const summary = serializeLetterSummary(letter, now);
  if (summary.status === LETTER_STATUS.SEALED) {
    return summary;
  }

  return {
    ...summary,
    message: letter.message ?? null,
    mood: letter.mood ?? null,
  };
}

export { getLetterStatus, serializeLetterDetail, serializeLetterSummary };
