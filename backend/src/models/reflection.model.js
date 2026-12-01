import { Schema, model } from "mongoose";

import { TEXT_LIMITS } from "../constants.js";

const reflectionSchema = new Schema(
  {
    letterId: {
      type: Schema.Types.ObjectId,
      ref: "Letter",
      required: true,
      unique: true,
      immutable: true,
    },
    content: {
      type: String,
      trim: true,
      required: true,
      maxLength: TEXT_LIMITS.content,
    },
  },
  { timestamps: true },
);

const Reflection = model("Reflection", reflectionSchema);

export { Reflection };
