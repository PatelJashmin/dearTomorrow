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
      "Set VITE_API_URL in frontend/.env to the backend API URL, then restart Vite.",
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
  let response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (signal?.aborted || cause.name === "AbortError") throw cause;
    throw new ApiError(
      "Could not reach Dear Tomorrow. Check that the backend is running and try again.",
      {
        kind: "network",
        cause,
      },
    );
  }

  let envelope;
  try {
    envelope = await response.json();
  } catch (cause) {
    if (signal?.aborted || cause.name === "AbortError") throw cause;
    throw new ApiError(
      "The backend returned an unreadable response. Check the configured API URL.",
      {
        kind: "response",
        statusCode: response.status,
        cause,
      },
    );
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
