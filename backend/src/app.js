import cors from "cors";
import express from "express";

import { handleError } from "./middlewares/error.middleware.js";
import { letterRouter } from "./routes/letter.routes.js";
import { ApiError } from "./utils/apiError.utils.js";

const app = express();
const corsOrigin = process.env.CORS_ORIGIN?.trim();
const allowedOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
if (corsOrigin) allowedOrigins.push(corsOrigin);

app.disable("x-powered-by");
app.use(
  cors({
    origin: corsOrigin === "*" ? "*" : allowedOrigins,
    exposedHeaders: ["X-Server-Time"],
  }),
);
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.is("application/json") === false &&
    req.get("Content-Length") !== "0"
  ) {
    throw new ApiError(415, "Use application/json for the request body.");
  }
  next();
});
app.use(express.json());
app.use(["/api/v1/letters", "/api/letters"], letterRouter);

app.use(() => {
  throw new ApiError(404, "Route not found.");
});
app.use(handleError);

export { app };
export default app;
