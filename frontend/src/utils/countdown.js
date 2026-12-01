function secondsRemaining(unlockAt, serverTime, elapsedMs) {
  const target = Date.parse(unlockAt);
  const start = Date.parse(serverTime);
  if (!Number.isFinite(target) || !Number.isFinite(start)) return null;
  return Math.max(
    0,
    Math.ceil((target - start - Math.max(0, elapsedMs)) / 1000),
  );
}

function countdownParts(seconds) {
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

export { countdownParts, secondsRemaining };
