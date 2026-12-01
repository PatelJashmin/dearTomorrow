import mongoose from "mongoose";

import { Letter } from "../models/letter.model.js";
import { Reflection } from "../models/reflection.model.js";

async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is required. See backend/.env.example.");
  }

  const hasDatabaseName = /^mongodb(?:\+srv)?:\/\/[^/?#]+\/[^/?#]/.test(uri);
  try {
    await mongoose.connect(uri, {
      ...(hasDatabaseName ? {} : { dbName: "dear_tomorrow" }),
      serverSelectionTimeoutMS: 5000,
      autoCreate: true,
      autoIndex: true,
    });

    // Wait for MongoDB to build the unique reflection index before accepting traffic.
    await Promise.all([Letter.init(), Reflection.init()]);
    return mongoose.connection;
  } catch (error) {
    await mongoose.disconnect().catch(() => {});
    throw new Error(
      `MongoDB initialization failed (${error.name}). Check MONGODB_URI, network access, and database permissions.`,
      { cause: error },
    );
  }
}

export { connectDatabase };
