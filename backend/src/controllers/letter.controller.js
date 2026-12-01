import * as letters from "../services/letter.service.js";
import { ApiResponse } from "../utils/apiResponse.utils.js";
import { asyncHandler } from "../utils/asyncHandler.utils.js";
import {
  validateDraft,
  validateEmptyBody,
  validateId,
} from "../utils/validation.utils.js";

const createDraft = asyncHandler(async (req, res) => {
  const letter = await letters.createDraft(validateDraft(req.body));
  res.status(201).json(new ApiResponse(201, letter, "Draft created."));
});

const listLetters = asyncHandler(async (req, res) => {
  const now = new Date();
  const summaries = await letters.listLetters(now);
  res.set("X-Server-Time", now.toISOString());
  res.status(200).json(new ApiResponse(200, summaries, "Letters retrieved."));
});

const getLetter = asyncHandler(async (req, res) => {
  const now = new Date();
  const letter = await letters.getLetter(validateId(req.params.id), now);
  res.set("X-Server-Time", now.toISOString());
  res.status(200).json(new ApiResponse(200, letter, "Letter retrieved."));
});

const updateDraft = asyncHandler(async (req, res) => {
  const id = validateId(req.params.id);
  const letter = await letters.updateDraft(
    id,
    validateDraft(req.body, { partial: true }),
  );
  res.status(200).json(new ApiResponse(200, letter, "Draft updated."));
});

const deleteDraft = asyncHandler(async (req, res) => {
  const id = validateId(req.params.id);
  validateEmptyBody(req.body);
  const deleted = await letters.deleteDraft(id);
  res.status(200).json(new ApiResponse(200, deleted, "Draft deleted."));
});

const sealDraft = asyncHandler(async (req, res) => {
  const id = validateId(req.params.id);
  validateEmptyBody(req.body);
  const { letter, now } = await letters.sealDraft(id);
  res.set("X-Server-Time", now.toISOString());
  res.status(200).json(new ApiResponse(200, letter, "Letter sealed."));
});

export {
  createDraft,
  deleteDraft,
  getLetter,
  listLetters,
  sealDraft,
  updateDraft,
};
