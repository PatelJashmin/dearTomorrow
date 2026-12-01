import { useEffect, useState } from "react";

import { getLetterById } from "../../services/api.js";
import { countdownParts, secondsRemaining } from "../../utils/countdown.js";
import styles from "./Countdown.module.css";

function Countdown({ id, unlockAt, serverTime, receivedAt, onUnlocked }) {
  const [seconds, setSeconds] = useState(() =>
    secondsRemaining(unlockAt, serverTime, performance.now() - receivedAt),
  );
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const needsCheck = seconds === 0 || seconds === null;

  useEffect(() => {
    if (needsCheck) return;
    function tick() {
      // Measure elapsed time so a background tab cannot make the countdown drift.
      setSeconds(
        secondsRemaining(unlockAt, serverTime, performance.now() - receivedAt),
      );
    }
    const interval = window.setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [needsCheck, unlockAt, serverTime, receivedAt]);

  useEffect(() => {
    if (!needsCheck) return;
    const controller = new AbortController();
    let timer;

    async function check(remainingRetries) {
      try {
        const response = await getLetterById(id, { signal: controller.signal });
        if (controller.signal.aborted) return;
        // The timer only triggers a check. The API decides whether reading is allowed.
        if (response.data.status === "unlocked") {
          onUnlocked(response);
        } else if (remainingRetries > 0) {
          timer = window.setTimeout(() => check(remainingRetries - 1), 1500);
        } else {
          setError("The letter is still sealed. Check again shortly.");
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message);
      }
    }

    void check(2);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [needsCheck, id, attempt, onUnlocked]);

  function retry() {
    setError("");
    setAttempt((previous) => previous + 1);
  }

  if (error) {
    return (
      <div>
        <p role="alert">{error}</p>
        <button type="button" className="button secondary" onClick={retry}>
          Check again
        </button>
      </div>
    );
  }
  if (needsCheck)
    return <p role="status">Checking whether your letter is ready…</p>;

  return (
    <div
      className={styles.timer}
      role="timer"
      aria-label="Time remaining until unlock"
    >
      {Object.entries(countdownParts(seconds)).map(([unit, value]) => (
        <div key={unit} className={styles.unit}>
          <span className={styles.number}>
            {String(value).padStart(2, "0")}
          </span>
          <span>{unit}</span>
        </div>
      ))}
    </div>
  );
}

export { Countdown };
