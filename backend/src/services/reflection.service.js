import { LETTER_STATUS } from "../constants.js";
import { Letter } from "../models/letter.model.js";
import { Reflection } from "../models/reflection.model.js";
import { ApiError } from "../utils/apiError.utils.js";
import { getLetterStatus } from "../utils/letter.utils.js";

async function requireUnlockedLetter(id) {
  const letter = await Letter.findById(id).select("sealedAt unlockAt").lean();
  if (!letter) {
    throw new ApiError(404, "Letter not found.");
  }
  if (getLetterStatus(letter, new Date()) !== LETTER_STATUS.UNLOCKED) {
    throw new ApiError(
      409,
      "Reflections are available after the letter unlocks.",
    );
  }
}

function serializeReflection(reflection) {
  return {
    id: reflection._id.toString(),
    letterId: reflection.letterId.toString(),
    content: reflection.content,
    createdAt: reflection.createdAt,
    updatedAt: reflection.updatedAt,
  };
}

const getReflection = async (id) => {
  await requireUnlockedLetter(id);
  const reflection = await Reflection.findOne({ letterId: id }).lean();
  return reflection ? serializeReflection(reflection) : null;
};

const upsertReflection = async (id, content) => {
  await requireUnlockedLetter(id);
  const filter = { letterId: id };
  const update = { $set: { content } };
  const options = { returnDocument: "after", runValidators: true };

  try {
    const result = await Reflection.findOneAndUpdate(filter, update, {
      ...options,
      upsert: true,
      includeResultMetadata: true,
    });
    return {
      reflection: serializeReflection(result.value),
      created: !result.lastErrorObject.updatedExisting,
    };
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
    // A concurrent insert can win the unique-index check. Update its reflection.
    const reflection = await Reflection.findOneAndUpdate(
      filter,
      update,
      options,
    );
    if (!reflection) {
      throw error;
    }
    return { reflection: serializeReflection(reflection), created: false };
  }
};

export { getReflection, upsertReflection };
