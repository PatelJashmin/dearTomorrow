import mongoose from "mongoose";

import { ApiError } from "../utils/apiError.utils.js";

const bodyErrors = {
  "entity.parse.failed": [400, "Request body must be valid JSON."],
  "entity.too.large": [413, "Request body is too large."],
  "request.aborted": [400, "Request body was interrupted."],
  "request.size.invalid": [
    400,
    "Request body size did not match Content-Length.",
  ],
  "charset.unsupported": [415, "Request body character set is unsupported."],
  "encoding.unsupported": [415, "Request body encoding is unsupported."],
};

const validationMessages = {
  required: "This field is required.",
  nonblank: "Enter nonblank text.",
  future: "Choose an unlock time in the future.",
  enum: "Choose a supported value.",
};

function handleError(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let apiError = error;
  if (!(error instanceof ApiError)) {
    if (Object.hasOwn(bodyErrors, error?.type)) {
      apiError = new ApiError(...bodyErrors[error.type]);
    } else if (error instanceof mongoose.Error.ValidationError) {
      const fields = Object.entries(error.errors).map(([field, issue]) => ({
        field,
        message: validationMessages[issue.kind] ?? "Check this field.",
      }));
      apiError = new ApiError(422, "Check the supplied fields.", fields);
    } else if (error instanceof URIError && error.status === 400) {
      apiError = new ApiError(400, "Invalid URL encoding.");
    } else {
      // Driver and validation error messages can include private request values.
      console.error("Unexpected request error:", error?.name ?? "Error");
      apiError = new ApiError(500, "An unexpected error occurred.");
    }
  }

  return res.status(apiError.statusCode).json({
    statusCode: apiError.statusCode,
    data: null,
    message: apiError.message,
    errors: apiError.errors,
    success: false,
  });
}

export { handleError };
