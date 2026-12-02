class ApiError extends Error {
  constructor(message, { kind, statusCode = null, errors = [], cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
    this.kind = kind;
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

function getApiBase() {
  const configured = import.meta.env.VITE_API_URL?.trim();
  let url;
  try {
    url = new URL(configured);
  } catch {
    throw new ApiError(
      "Set VITE_API_URL in the frontend environment, then restart Vite or redeploy the frontend.",
      {
        kind: "configuration",
      },
    );
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.pathname.replace(/\/+$/, "").endsWith("/api/v1") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new ApiError(
      "VITE_API_URL must be an HTTP or HTTPS URL ending in /api/v1.",
      {
        kind: "configuration",
      },
    );
  }
  return url.href.replace(/\/+$/, "");
}

async function request(path, { method = "GET", body, signal } = {}) {
  const url = getApiBase() + path;
  const controller = new AbortController();
  const abortRequest = () => controller.abort(signal.reason);
  if (signal?.aborted) abortRequest();
  else signal?.addEventListener("abort", abortRequest, { once: true });
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response;
  let envelope;
  try {
    response = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    envelope = await response.json();
  } catch (cause) {
    if (signal?.aborted) throw cause;
    if (controller.signal.aborted || !response) {
      throw new ApiError(
        "Dear Tomorrow could not be reached in time. Try again shortly.",
        {
          kind: "network",
          cause,
        },
      );
    }
    if ([502, 503, 504].includes(response.status)) {
      throw new ApiError(
        "Dear Tomorrow is temporarily unavailable. Try again shortly.",
        {
          kind: "http",
          statusCode: response.status,
          cause,
        },
      );
    }
    throw new ApiError(
      "The backend returned an unreadable response. Check the configured API URL.",
      {
        kind: "response",
        statusCode: response.status,
        cause,
      },
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortRequest);
  }

  if (!response.ok) {
    throw new ApiError(
      typeof envelope?.message === "string"
        ? envelope.message
        : "The backend could not complete the request.",
      {
        kind: "http",
        statusCode: response.status,
        errors: Array.isArray(envelope?.errors) ? envelope.errors : [],
      },
    );
  }

  if (envelope?.success !== true || !Object.hasOwn(envelope, "data")) {
    throw new ApiError(
      "The backend returned an unexpected response. Check the configured API URL.",
      {
        kind: "response",
        statusCode: response.status,
      },
    );
  }

  return {
    data: envelope.data,
    serverTime: response.headers.get("X-Server-Time"),
  };
}

const letterPath = (id) => "/letters/" + encodeURIComponent(id);
const createLetter = (body, options) =>
  request("/letters", { ...options, method: "POST", body });
const getLetters = (options) => request("/letters", options);
const getLetterById = (id, options) => request(letterPath(id), options);
const updateLetter = (id, body, options) =>
  request(letterPath(id), { ...options, method: "PATCH", body });
const deleteLetter = (id, options) =>
  request(letterPath(id), { ...options, method: "DELETE" });
const sealLetter = (id, options) =>
  request(letterPath(id) + "/seal", { ...options, method: "PATCH" });
const getReflection = (id, options) =>
  request(letterPath(id) + "/reflection", options);
const saveReflection = (id, body, options) =>
  request(letterPath(id) + "/reflection", { ...options, method: "PUT", body });

export {
  createLetter,
  deleteLetter,
  getLetterById,
  getLetters,
  getReflection,
  saveReflection,
  sealLetter,
  updateLetter,
};
