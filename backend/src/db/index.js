import mongoose from "mongoose";

import { Letter } from "../models/letter.model.js";
import { Reflection } from "../models/reflection.model.js";

let connectionPromise;

function connectDatabase() {
  // Concurrent requests in the same process share startup and the resulting pool.
  connectionPromise ??= initializeDatabase().catch((error) => {
    connectionPromise = undefined;
    throw error;
  });
  return connectionPromise;
}

async function initializeDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI is required. See backend/.env.example.");
  }

  const hasDatabaseName = /^mongodb(?:\+srv)?:\/\/[^/?#]+\/[^/?#]/.test(uri);
  try {
    await mongoose.connect(uri, {
      ...(hasDatabaseName ? {} : { dbName: "dear_tomorrow" }),
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 5,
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
