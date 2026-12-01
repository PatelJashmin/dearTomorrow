import { Schema, model } from "mongoose";

import {
  ENVELOPE_COLORS,
  LETTER_CATEGORIES,
  LETTER_MOODS,
  TEXT_LIMITS,
} from "../constants.js";

function requiredWhenSealed() {
  return this.sealedAt != null;
}

const letterSchema = new Schema(
  {
    title: {
      type: String,
      trim: true,
      maxLength: TEXT_LIMITS.title,
      default: null,
      required: requiredWhenSealed,
    },
    message: {
      type: String,
      default: null,
      maxLength: TEXT_LIMITS.message,
      select: false,
      required: requiredWhenSealed,
      validate: {
        validator(value) {
          return !this.sealedAt || value.trim().length > 0;
        },
        message: "A sealed letter must have a nonblank message.",
        type: "nonblank",
      },
    },
    category: {
      type: String,
      enum: LETTER_CATEGORIES,
      default: null,
      required: requiredWhenSealed,
    },
    mood: {
      type: String,
      enum: LETTER_MOODS,
      default: null,
      select: false,
    },
    envelopeColor: {
      type: String,
      trim: true,
      enum: ENVELOPE_COLORS,
      default: null,
      required: requiredWhenSealed,
    },
    unlockAt: {
      type: Date,
      default: null,
      required: requiredWhenSealed,
      validate: {
        validator(value) {
          return !this.sealedAt || value > this.sealedAt;
        },
        message: "The unlock date must be later than the sealing date.",
        type: "future",
      },
    },
    sealedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const Letter = model("Letter", letterSchema);

export { Letter };
