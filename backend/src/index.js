import "dotenv/config";

import { once } from "node:events";

import { app } from "./app.js";
import { connectDatabase } from "./db/index.js";

async function startServer() {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  const database = await connectDatabase();

  const host = "127.0.0.1";
  try {
    const server = app.listen(port, host);
    await once(server, "listening");
    console.log(`Dear Tomorrow is listening at http://${host}:${port}`);
  } catch (error) {
    await database.close();
    throw error;
  }
}

try {
  await startServer();
} catch (error) {
  console.error("Could not start Dear Tomorrow:", error.message);
  process.exitCode = 1;
}
