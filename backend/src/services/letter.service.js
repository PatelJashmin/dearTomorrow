import { Letter } from "../models/letter.model.js";
import { ApiError } from "../utils/apiError.utils.js";
import {
  serializeLetterDetail,
  serializeLetterSummary,
} from "../utils/letter.utils.js";
import { invalidField } from "../utils/validation.utils.js";

const summaryFields =
  "title category envelopeColor createdAt updatedAt unlockAt sealedAt";
const privateFields = "+message +mood";

async function rejectDraftWrite(id, conflictMessage) {
  if (!(await Letter.exists({ _id: id }))) {
    throw new ApiError(404, "Letter not found.");
  }
  throw new ApiError(409, conflictMessage);
}

const createDraft = async (fields) => {
  const letter = await Letter.create(fields);
  return serializeLetterDetail(letter, new Date());
};

const listLetters = async (now) => {
  const letters = await Letter.find()
    .select(summaryFields)
    .sort({ createdAt: -1, _id: -1 })
    .lean();
  return letters.map((letter) => serializeLetterSummary(letter, now));
};

const getLetter = async (id, now) => {
  // The access condition and private-field selection must happen in the same read.
  const readableLetter = await Letter.findOne({
    _id: id,
    $or: [{ sealedAt: null }, { unlockAt: { $lte: now } }],
  })
    .select(privateFields)
    .lean();
  if (readableLetter) {
    return serializeLetterDetail(readableLetter, now);
  }

  const letter = await Letter.findById(id).select(summaryFields).lean();
  if (!letter) {
    throw new ApiError(404, "Letter not found.");
  }
  return serializeLetterSummary(letter, now);
};

const updateDraft = async (id, fields) => {
  const letter = await Letter.findOneAndUpdate(
    { _id: id, sealedAt: null },
    { $set: fields, $inc: { __v: 1 } },
    { returnDocument: "after", runValidators: true },
  )
    .select(privateFields)
    .lean();
  if (!letter) {
    await rejectDraftWrite(id, "Only drafts can be updated.");
  }
  return serializeLetterDetail(letter, new Date());
};

const deleteDraft = async (id) => {
  const letter = await Letter.findOneAndDelete({ _id: id, sealedAt: null })
    .select("_id")
    .lean();
  if (!letter) {
    await rejectDraftWrite(id, "Only drafts can be deleted.");
  }
  return { id: letter._id.toString() };
};

const sealDraft = async (id) => {
  const draft = await Letter.findOne({ _id: id, sealedAt: null }).select(
    privateFields,
  );
  if (!draft) {
    await rejectDraftWrite(id, "Only drafts can be sealed.");
  }

  draft.sealedAt = new Date();
  await draft.validate();

  const now = new Date();
  if (draft.unlockAt <= now) {
    throw invalidField("unlockAt", "Choose an unlock time in the future.");
  }

  const version = draft.__v ?? null;
  // Check the validated version and deadline again when MongoDB executes the write.
  const letter = await Letter.findOneAndUpdate(
    {
      _id: id,
      sealedAt: null,
      __v: version,
      $expr: { $gt: ["$unlockAt", "$$NOW"] },
    },
    { $set: { sealedAt: now }, $inc: { __v: 1 } },
    { returnDocument: "after", runValidators: true },
  )
    .select(summaryFields)
    .lean();
  if (!letter) {
    const current = await Letter.findById(id).select("sealedAt __v").lean();
    if (!current) {
      throw new ApiError(404, "Letter not found.");
    }
    if (current.sealedAt == null && (current.__v ?? null) === version) {
      throw invalidField("unlockAt", "Choose an unlock time in the future.");
    }
    throw new ApiError(
      409,
      "The draft changed while sealing. Reload it and try again.",
    );
  }
  return { letter: serializeLetterSummary(letter, now), now };
};

export {
  createDraft,
  deleteDraft,
  getLetter,
  listLetters,
  sealDraft,
  updateDraft,
};
