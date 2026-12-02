import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const temp = await mkdtemp(join(tmpdir(), "dear-tomorrow-test-"));
const backend = fileURLToPath(new URL("../", import.meta.url));
const mongoBinary = process.env.MONGOD_BINARY || "mongod";
const env = {
  ...process.env,
  NODE_ENV: "development",
  CORS_ORIGIN: "http://localhost:5173",
};
const cases = [];
let daemon, startup, connection, server, base;

async function spawnProcess(command, args, options) {
  const process = spawn(command, args, { stdio: "inherit", ...options });
  await once(process, "spawn");
  return process;
}

async function stop(process) {
  if (
    process?.pid &&
    process.exitCode === null &&
    process.signalCode === null
  ) {
    const exited = once(process, "exit");
    process.kill("SIGTERM");
    await exited;
  }
}

async function freePort() {
  const reservation = createServer();
  const address = once(reservation, "listening");
  reservation.listen(0, "127.0.0.1");
  await address;
  const { port } = reservation.address();
  await new Promise((done) => reservation.close(done));
  return port;
}

async function waitFor(action, attempts = 60) {
  let error;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await action();
    } catch (reason) {
      error = reason;
      await delay(100);
    }
  }
  throw error;
}

async function request(method, path, expected, data, headers = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  assert.equal(
    response.status,
    expected,
    `${method} ${path} gave ${response.status}: ${JSON.stringify(result)}`,
  );
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(result.statusCode, expected);
  assert.equal(result.success, expected < 400);
  if (expected >= 400) {
    assert.equal(result.data, null);
    assert.ok(Array.isArray(result.errors));
  }
  return { result, headers: response.headers, data: result.data };
}

function completeLetter(updates = {}) {
  return {
    title: "A completed letter",
    message: "  My original message.\n",
    category: "goals",
    mood: "hopeful",
    envelopeColor: "sage",
    unlockAt: "2099-06-01T12:00:00+05:30",
    ...updates,
  };
}

async function create(data) {
  return (await request("POST", "/api/v1/letters", 201, data)).data;
}

function assertRestricted(letter) {
  assert.equal(letter.status, "sealed");
  assert.equal("message" in letter, false);
  assert.equal("mood" in letter, false);
}

try {
  const mongoPort = await freePort();
  const appPort = await freePort();
  const uri = `mongodb://127.0.0.1:${mongoPort}/dear_tomorrow_phase2_${process.pid}`;
  await mkdir(resolve(temp, "data"), { recursive: true });
  daemon = await spawnProcess(mongoBinary, [
    "--bind_ip",
    "127.0.0.1",
    "--port",
    String(mongoPort),
    "--dbpath",
    resolve(temp, "data"),
    "--logpath",
    resolve(temp, "mongo.log"),
  ]);
  startup = await spawnProcess(process.execPath, ["src/index.js"], {
    cwd: backend,
    env: { ...env, MONGODB_URI: uri, PORT: String(appPort) },
  });
  base = `http://127.0.0.1:${appPort}`;
  await waitFor(() => request("GET", "/api/v1/letters", 200));
  cases.push("Normal entry point and isolated MongoDB startup");
  await stop(startup);

  const watchPort = await freePort();
  startup = await spawnProcess(process.execPath, ["--watch", "src/index.js"], {
    cwd: backend,
    env: { ...env, MONGODB_URI: uri, PORT: String(watchPort) },
  });
  base = `http://127.0.0.1:${watchPort}`;
  await waitFor(() => request("GET", "/api/v1/letters", 200));
  cases.push(
    "Development watch startup serves requests against the isolated database",
  );
  await stop(startup);

  const deployedOrigin = "https://dear-tomorrow.example";
  process.env.MONGODB_URI = "";
  process.env.CORS_ORIGIN = deployedOrigin;
  const { connectDatabase } = await import("../src/db/index.js");
  const { default: app } = await import("../src/app.js");
  const { Letter } = await import("../src/models/letter.model.js");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}`;

  const preflight = await fetch(base + "/api/v1/letters", {
    method: "OPTIONS",
    headers: {
      Origin: deployedOrigin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    deployedOrigin,
  );
  await request("GET", "/", 404);
  await request("GET", "/api/v1/letters/missing/route", 404);
  await request("GET", "/api/v1/letters", 503);

  const unavailablePort = await freePort();
  process.env.MONGODB_URI = `mongodb://127.0.0.1:${unavailablePort}/unavailable`;
  await request("GET", "/api/v1/letters", 503);

  process.env.MONGODB_URI = uri;
  const [local, deployed, denied] = await Promise.all(
    [env.CORS_ORIGIN, deployedOrigin, "https://unlisted.example"].map(
      (origin) =>
        request("GET", "/api/v1/letters", 200, undefined, { Origin: origin }),
    ),
  );
  assert.equal(
    local.headers.get("access-control-allow-origin"),
    env.CORS_ORIGIN,
  );
  assert.equal(
    deployed.headers.get("access-control-allow-origin"),
    deployedOrigin,
  );
  assert.match(
    deployed.headers.get("access-control-expose-headers"),
    /X-Server-Time/i,
  );
  assert.ok(deployed.headers.get("x-server-time"));
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
  connection = await connectDatabase();
  const database = connection.db;
  assert.ok(
    (await database.collection("reflections").indexes()).some(
      (index) => index.key.letterId === 1 && index.unique,
    ),
  );
  cases.push(
    "Default Express export connects on demand and recovers from failed startup",
  );

  const draft = await create({});
  const draftRoute = "/api/v1/letters/" + draft.id;
  assert.equal(draft.status, "draft");
  assert.equal(draft.title, null);
  assert.equal(draft.message, null);
  assert.equal(draft.sealedAt, null);
  assert.ok(draft.createdAt && draft.updatedAt);
  cases.push("Create and return an incomplete draft");

  const draftDetail = await request("GET", draftRoute, 200);
  assert.deepEqual(draftDetail.data, draft);
  assert.ok(draftDetail.headers.get("x-server-time"));
  const patch = await request("PATCH", draftRoute, 200, {
    title: "  A draft  ",
    message: " Private text\n",
  });
  const olderDatePatch = await request("PATCH", draftRoute, 200, {
    unlockAt: "2000-01-01T05:30:00+05:30",
  });
  assert.equal(patch.data.title, "A draft");
  assert.equal(olderDatePatch.data.message, " Private text\n");
  assert.equal(olderDatePatch.data.unlockAt, "2000-01-01T00:00:00.000Z");
  assert.equal(olderDatePatch.data.createdAt, draft.createdAt);
  assert.ok(olderDatePatch.data.updatedAt >= draft.updatedAt);
  cases.push(
    "Read and partially update a draft, including a past date and preserved fields",
  );

  const empty = await create({});
  const emptyPath = "/api/v1/letters/" + empty.id;
  const missingFields = await request("PATCH", emptyPath + "/seal", 422);
  assert.deepEqual(
    missingFields.result.errors.map(({ field }) => field).sort(),
    ["category", "envelopeColor", "message", "title", "unlockAt"],
  );
  const past = await create(
    completeLetter({ unlockAt: "2000-01-01T00:00:00Z" }),
  );
  const pastSeal = await request(
    "PATCH",
    "/api/v1/letters/" + past.id + "/seal",
    422,
  );
  assert.ok(pastSeal.result.errors.some(({ field }) => field === "unlockAt"));
  cases.push("Reject sealing an incomplete draft or a past unlock date");

  for (const [method, payload] of [
    ["GET", undefined],
    ["PUT", { content: "Draft reflection" }],
  ]) {
    await request(method, draftRoute + "/reflection", 409, payload);
  }
  const deleted = await request("DELETE", draftRoute, 200);
  assert.deepEqual(deleted.data, { id: draft.id });
  await request("GET", draftRoute, 404);
  cases.push("Reject draft reflections and delete a draft");

  const complete = await create(completeLetter());
  const letterRoute = "/api/v1/letters/" + complete.id;
  const sealed = await request("PATCH", letterRoute + "/seal", 200);
  assertRestricted(sealed.data);
  assert.equal(sealed.data.unlockAt, "2099-06-01T06:30:00.000Z");
  assert.equal(sealed.headers.get("x-server-time"), sealed.data.sealedAt);
  assertRestricted((await request("GET", letterRoute, 200)).data);
  const list = await request("GET", "/api/letters", 200, undefined, {
    Origin: env.CORS_ORIGIN,
  });
  assert.equal(list.data[0].id, complete.id);
  assert.ok(
    list.data.every((letter) => !("message" in letter) && !("mood" in letter)),
  );
  assert.ok(
    list.headers.get("access-control-expose-headers").includes("X-Server-Time"),
  );
  assert.equal(
    list.headers.get("access-control-allow-origin"),
    env.CORS_ORIGIN,
  );
  cases.push(
    "Seal, list and read metadata through both prefixes with cache and clock headers",
  );

  await request("PATCH", letterRoute, 409, { title: "Edited after sealing" });
  await request("DELETE", letterRoute, 409);
  await request("PATCH", letterRoute + "/seal", 409);
  await request("GET", letterRoute + "/reflection", 409);
  await request("PUT", letterRoute + "/reflection", 409, {
    content: "Sealed reflection",
  });
  const stored = await database
    .collection("letters")
    .findOne({ _id: new Letter.base.Types.ObjectId(complete.id) });
  assert.equal(stored.message, complete.message);
  assert.equal(stored.mood, complete.mood);
  assert.equal("status" in stored, false);
  assert.ok(stored.unlockAt instanceof Date);
  cases.push(
    "Reject sealed edits, deletion, resealing and reflections, preserving original fields",
  );

  const automaticUnlock = new Date(Date.now() + 2500);
  const timed = await create(
    completeLetter({ unlockAt: automaticUnlock.toISOString() }),
  );
  const timedRoute = "/api/v1/letters/" + timed.id;
  const timedSeal = await request("PATCH", timedRoute + "/seal", 200);
  assertRestricted(timedSeal.data);
  assertRestricted((await request("GET", timedRoute, 200)).data);
  await delay(Math.max(0, automaticUnlock.getTime() - Date.now()) + 20);
  const automaticallyUnlocked = (await request("GET", timedRoute, 200)).data;
  assert.equal(automaticallyUnlocked.status, "unlocked");
  assert.equal(automaticallyUnlocked.message, timed.message);
  assert.equal(automaticallyUnlocked.updatedAt, timedSeal.data.updatedAt);
  cases.push(
    "A sealed letter unlocks on a later read with no database status write",
  );

  const now = Date.now();
  const { insertedId } = await database.collection("letters").insertOne({
    ...completeLetter({
      title: "Unlocked fixture",
      unlockAt: new Date(now - 1000),
    }),
    sealedAt: new Date(now - 2000),
    createdAt: new Date(now - 3000),
    updatedAt: new Date(now - 2000),
  });
  const unlockedRoute = "/api/v1/letters/" + insertedId;
  const unlocked = (await request("GET", unlockedRoute, 200)).data;
  assert.equal(unlocked.status, "unlocked");
  assert.equal(unlocked.message, complete.message);
  assert.equal(unlocked.mood, "hopeful");
  await request("PATCH", unlockedRoute, 409, { message: "Modified" });
  await request("DELETE", unlockedRoute, 409);
  assert.equal(
    (await request("GET", unlockedRoute + "/reflection", 200)).data,
    null,
  );
  cases.push(
    "Read unlocked content and an empty reflection while keeping the original immutable",
  );

  const reflectionRoute = unlockedRoute + "/reflection";
  await request("PUT", reflectionRoute, 422, { content: "   " });
  const initial = (
    await request("PUT", reflectionRoute, 201, {
      content: "My first reflection",
    })
  ).data;
  const changed = (
    await request("PUT", reflectionRoute, 200, {
      content: "  Updated reflection ",
    })
  ).data;
  assert.equal(initial.id, changed.id);
  assert.equal(changed.letterId, insertedId.toString());
  assert.equal(changed.createdAt, initial.createdAt);
  assert.ok(changed.updatedAt >= initial.updatedAt);
  assert.equal(changed.content, "Updated reflection");
  assert.deepEqual((await request("GET", reflectionRoute, 200)).data, changed);
  assert.deepEqual((await request("GET", unlockedRoute, 200)).data, unlocked);
  cases.push(
    "Create, update and read a reflection with stable identity and independent timestamps",
  );

  const secondUnlocked = await database.collection("letters").insertOne({
    sealedAt: new Date(now - 2000),
    unlockAt: new Date(now - 1000),
  });
  const parallelRoute =
    "/api/v1/letters/" + secondUnlocked.insertedId + "/reflection";
  const concurrent = await Promise.all(
    Array.from({ length: 12 }, (_, index) =>
      fetch(base + parallelRoute, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Reflection " + index }),
      }),
    ),
  );
  const parallelData = await Promise.all(
    concurrent.map((response) => response.json()),
  );
  assert.equal(concurrent.filter(({ status }) => status === 201).length, 1);
  assert.ok(concurrent.every(({ status }) => status === 200 || status === 201));
  assert.equal(new Set(parallelData.map(({ data }) => data.id)).size, 1);
  assert.equal(
    await database
      .collection("reflections")
      .countDocuments({ letterId: secondUnlocked.insertedId }),
    1,
  );
  cases.push("Twelve concurrent reflection writes create one reflection");

  const race = await create(completeLetter());
  const raceRoute = "/api/v1/letters/" + race.id;
  const originalValidate = Letter.prototype.validate;
  const validated = Promise.withResolvers();
  const resume = Promise.withResolvers();
  Letter.prototype.validate = async function (...args) {
    await originalValidate.apply(this, args);
    if (this.id === race.id && this.sealedAt) {
      validated.resolve();
      await resume.promise;
    }
  };
  const rejectStale = request("PATCH", raceRoute + "/seal", 409);
  try {
    await Promise.race([
      validated.promise,
      delay(2000).then(() => {
        throw new Error("Sealing did not reach the validation barrier");
      }),
    ]);
    await request("PATCH", raceRoute, 200, { message: "" });
  } finally {
    resume.resolve();
    Letter.prototype.validate = originalValidate;
    await rejectStale;
  }
  const afterRace = (await request("GET", raceRoute, 200)).data;
  assert.equal(afterRace.status, "draft");
  assert.equal(afterRace.message, "");
  cases.push(
    "Concurrent edit after validation cancels sealing of a stale draft",
  );

  const secondRace = await create(completeLetter());
  const secondRaceRoute = "/api/v1/letters/" + secondRace.id;
  const racingWrites = await Promise.all([
    fetch(base + secondRaceRoute + "/seal", { method: "PATCH" }),
    fetch(base + secondRaceRoute, { method: "DELETE" }),
  ]);
  const codes = racingWrites.map(({ status }) => status);
  assert.ok(
    (codes[0] === 200 && codes[1] === 409) ||
      (codes[0] === 404 && codes[1] === 200),
    `Unexpected seal/delete statuses ${codes.join("/")}`,
  );
  await Promise.all(racingWrites.map((response) => response.json()));
  cases.push("Concurrent deletion and sealing cannot both succeed");

  const multiple = await create(completeLetter());
  const multiplePath = "/api/letters/" + multiple.id;
  const seals = await Promise.all(
    Array.from({ length: 6 }, () =>
      fetch(base + multiplePath + "/seal", { method: "PATCH" }),
    ),
  );
  assert.equal(seals.filter(({ status }) => status === 200).length, 1);
  assert.ok(seals.every(({ status }) => status === 200 || status === 409));
  const sealResults = await Promise.all(
    seals.map((response) => response.json()),
  );
  assertRestricted(sealResults.find(({ success }) => success).data);
  assertRestricted((await request("GET", multiplePath, 200)).data);
  cases.push(
    "Only one simultaneous seal succeeds, including through the compatibility route",
  );

  const inFlight = await create(completeLetter());
  const inFlightPath = "/api/v1/letters/" + inFlight.id;
  const findOne = Letter.collection.findOne;
  const readWaiting = Promise.withResolvers();
  const releaseRead = Promise.withResolvers();
  Letter.collection.findOne = async function (filter, ...options) {
    if (filter.$or && String(filter._id) === inFlight.id) {
      readWaiting.resolve();
      await releaseRead.promise;
    }
    return findOne.call(this, filter, ...options);
  };
  const readResult = request("GET", inFlightPath, 200);
  try {
    await Promise.race([
      readWaiting.promise,
      delay(2000).then(() => {
        throw new Error("Read did not reach the database barrier");
      }),
    ]);
    assertRestricted(
      (await request("PATCH", inFlightPath + "/seal", 200)).data,
    );
  } finally {
    releaseRead.resolve();
    Letter.collection.findOne = findOne;
    assertRestricted((await readResult).data);
  }
  cases.push(
    "An in-flight detail read dispatched after sealing omits private fields",
  );

  const cutoff = new Date(Date.now() + 2500);
  const expiring = await create(
    completeLetter({ unlockAt: cutoff.toISOString() }),
  );
  const expiringPath = "/api/v1/letters/" + expiring.id;
  const findOneAndUpdate = Letter.collection.findOneAndUpdate;
  Letter.collection.findOneAndUpdate = async function (
    filter,
    update,
    ...options
  ) {
    if (update.$set?.sealedAt && String(filter._id) === expiring.id) {
      assert.ok(update.$set.sealedAt < cutoff);
      await delay(Math.max(0, cutoff.getTime() - Date.now()) + 20);
    }
    return findOneAndUpdate.call(this, filter, update, ...options);
  };
  try {
    const expired = await request("PATCH", expiringPath + "/seal", 422);
    assert.ok(expired.result.errors.some(({ field }) => field === "unlockAt"));
  } finally {
    Letter.collection.findOneAndUpdate = findOneAndUpdate;
  }
  assert.equal((await request("GET", expiringPath, 200)).data.status, "draft");
  cases.push(
    "Database rejects a sealing write that arrives after the unlock cutoff",
  );

  for (const [method, suffix, payload] of [
    ["GET", ""],
    ["PATCH", "", { title: "Valid patch" }],
    ["DELETE", ""],
    ["PATCH", "/seal"],
    ["GET", "/reflection"],
    ["PUT", "/reflection", { content: "Valid reflection" }],
  ]) {
    await request(method, "/api/v1/letters/not-an-id" + suffix, 400, payload);
    await request(
      method,
      "/api/v1/letters/000000000000000000000001" + suffix,
      404,
      payload,
    );
  }
  for (const payload of [
    { title: 7 },
    { message: { text: "not a string" } },
    { category: "unknown" },
    { mood: "unknown" },
    { envelopeColor: "unknown" },
    { title: "a".repeat(121) },
    { sealedAt: null },
    { createdAt: "2000-01-01T00:00:00.000Z" },
    { unlockAt: "2027-02-29T12:00:00Z" },
    { unlockAt: "2028-02-29T12:00:00" },
    { message: "a".repeat(20_001) },
    [],
    { title: { $eq: "A title" } },
    { $set: { sealedAt: null } },
  ]) {
    await request("POST", "/api/v1/letters", 422, payload);
  }
  await request("PUT", reflectionRoute, 422, {
    content: "Valid",
    letterId: draft.id,
  });
  await request(
    "POST",
    "/api/v1/letters",
    415,
    {},
    { "Content-Type": "text/plain" },
  );
  const malformed = await fetch(base + "/api/v1/letters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);
  assert.equal(
    (await malformed.json()).message,
    "Request body must be valid JSON.",
  );
  cases.push(
    "Reject invalid and nonexistent IDs, unapproved fields, unsupported values and invalid JSON",
  );

  const maximumDraft = await create({
    title: "a".repeat(120),
    message: "a".repeat(20_000),
  });
  assert.equal(maximumDraft.title.length, 120);
  assert.equal(maximumDraft.message.length, 20_000);
  await request("PUT", reflectionRoute, 422, { content: "a".repeat(10_001) });
  const maximumReflection = await request("PUT", reflectionRoute, 200, {
    content: "a".repeat(10_000),
  });
  assert.equal(maximumReflection.data.content.length, 10_000);
  for (const blankField of ["title", "message"]) {
    const blank = await create(completeLetter({ [blankField]: " \t " }));
    const invalid = await request(
      "PATCH",
      "/api/v1/letters/" + blank.id + "/seal",
      422,
    );
    assert.ok(invalid.result.errors.some(({ field }) => field === blankField));
  }
  cases.push(
    "Enforce text limits on both sides of the boundary and reject whitespace-only seals",
  );

  await Promise.all(
    Array.from({ length: 6 }, (_, index) =>
      request("PUT", reflectionRoute, 200, {
        content: "Concurrent edit " + index,
      }).then(({ data }) => {
        assert.equal(data.id, initial.id);
        assert.equal(data.createdAt, initial.createdAt);
      }),
    ),
  );
  assert.equal(
    await database
      .collection("reflections")
      .countDocuments({ letterId: insertedId }),
    1,
  );
  assert.deepEqual((await request("GET", unlockedRoute, 200)).data, unlocked);
  cases.push(
    "Concurrent reflection updates preserve identity and the original letter",
  );

  const aliasDraft = (await request("POST", "/api/letters", 201, {})).data;
  const aliasDraftPath = "/api/letters/" + aliasDraft.id;
  assert.equal(
    (await request("PATCH", aliasDraftPath, 200, { title: "Alias draft" })).data
      .title,
    "Alias draft",
  );
  await request("DELETE", aliasDraftPath, 200);
  const aliasReflectionPath = "/api/letters/" + insertedId + "/reflection";
  const aliasReflection = (
    await request("PUT", aliasReflectionPath, 200, {
      content: "Alias reflection",
    })
  ).data;
  assert.deepEqual(
    (await request("GET", aliasReflectionPath, 200)).data,
    aliasReflection,
  );
  assert.deepEqual(
    (await request("GET", reflectionRoute, 200)).data,
    aliasReflection,
  );
  cases.push(
    "Compatibility draft and reflection routes share the versioned contract",
  );

  const find = Letter.find;
  const log = console.error;
  const reported = [];
  const privateMarker = "private-fixture-content";
  Letter.find = () => {
    throw new Error(privateMarker);
  };
  console.error = (...args) => reported.push(args);
  try {
    const failure = (await request("GET", "/api/v1/letters", 500)).result;
    assert.deepEqual(failure, {
      statusCode: 500,
      data: null,
      message: "An unexpected error occurred.",
      errors: [],
      success: false,
    });
    assert.equal(reported.length, 1);
    assert.equal(JSON.stringify(reported).includes(privateMarker), false);
  } finally {
    Letter.find = find;
    console.error = log;
  }
  cases.push(
    "Unexpected failures keep private values out of responses and application logs",
  );

  for (const [index, name] of cases.entries())
    console.log(`${index + 1}. PASS ${name}`);
  console.log(`${cases.length} integration scenarios passed.`);
} finally {
  if (server) await new Promise((done) => server.close(done));
  if (connection) await connection.close();
  await stop(startup);
  await stop(daemon);
  await rm(temp, { recursive: true, force: true });
}
