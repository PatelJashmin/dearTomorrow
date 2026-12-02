import { Router } from "express";

import {
  createDraft,
  deleteDraft,
  getLetter,
  listLetters,
  sealDraft,
  updateDraft,
} from "../controllers/letter.controller.js";
import {
  getReflection,
  upsertReflection,
} from "../controllers/reflection.controller.js";
import { connectDatabase } from "../db/index.js";
import { ApiError } from "../utils/apiError.utils.js";

const letterRouter = Router();

async function requireDatabase(req, res, next) {
  try {
    await connectDatabase();
  } catch (error) {
    console.error(error.message);
    throw new ApiError(
      503,
      "The database is temporarily unavailable. Try again.",
    );
  }
  next();
}

letterRouter
  .route("/")
  .get(requireDatabase, listLetters)
  .post(requireDatabase, createDraft);
letterRouter.patch("/:id/seal", requireDatabase, sealDraft);
letterRouter
  .route("/:id/reflection")
  .get(requireDatabase, getReflection)
  .put(requireDatabase, upsertReflection);
letterRouter
  .route("/:id")
  .get(requireDatabase, getLetter)
  .patch(requireDatabase, updateDraft)
  .delete(requireDatabase, deleteDraft);

export { letterRouter };
