import * as reflections from "../services/reflection.service.js";
import { ApiResponse } from "../utils/apiResponse.utils.js";
import { asyncHandler } from "../utils/asyncHandler.utils.js";
import { validateId, validateReflection } from "../utils/validation.utils.js";

const getReflection = asyncHandler(async (req, res) => {
  const reflection = await reflections.getReflection(validateId(req.params.id));
  const message = reflection ? "Reflection retrieved." : "No reflection yet.";
  res.status(200).json(new ApiResponse(200, reflection, message));
});

const upsertReflection = asyncHandler(async (req, res) => {
  const id = validateId(req.params.id);
  const { reflection, created } = await reflections.upsertReflection(
    id,
    validateReflection(req.body),
  );
  const status = created ? 201 : 200;
  const message = created ? "Reflection created." : "Reflection updated.";
  res.status(status).json(new ApiResponse(status, reflection, message));
});

export { getReflection, upsertReflection };
