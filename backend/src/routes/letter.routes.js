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

const letterRouter = Router();

letterRouter.route("/").get(listLetters).post(createDraft);
letterRouter.patch("/:id/seal", sealDraft);
letterRouter.route("/:id/reflection").get(getReflection).put(upsertReflection);
letterRouter
  .route("/:id")
  .get(getLetter)
  .patch(updateDraft)
  .delete(deleteDraft);

export { letterRouter };
