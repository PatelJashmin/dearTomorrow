import { useEffect, useRef, useState } from "react";

import { TEXT_LIMITS } from "../../constants/letterOptions.js";
import { useApiResource } from "../../hooks/useApiResource.js";
import { getReflection, saveReflection } from "../../services/api.js";
import { formatDateTime } from "../../utils/date.js";
import { ErrorState, LoadingState } from "../common/ResourceStates.jsx";
import styles from "./LetterForm.module.css";

function ReflectionEditor({ id, reflection }) {
  const [saved, setSaved] = useState(reflection);
  const [content, setContent] = useState(reflection?.content ?? "");
  const [editing, setEditing] = useState(reflection === null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  function startEditing() {
    setContent(saved.content);
    setNotice("");
    setEditing(true);
  }

  function cancel() {
    setContent(saved.content);
    setError("");
    setEditing(false);
  }

  async function submit(event) {
    event.preventDefault();
    if (requestRef.current) return;
    if (!content.trim()) {
      setError("Write a reflection before saving.");
      return;
    }
    if (content.trim().length > TEXT_LIMITS.content) {
      setError("Keep your reflection within 10,000 characters.");
      return;
    }

    const request = new AbortController();
    requestRef.current = request;
    setPending(true);
    setError("");
    try {
      const { data } = await saveReflection(
        id,
        { content },
        { signal: request.signal },
      );
      if (request.signal.aborted) return;
      setSaved(data);
      setEditing(false);
      setNotice("Reflection saved.");
    } catch (failure) {
      if (!request.signal.aborted) setError(failure.message);
    } finally {
      requestRef.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }

  if (editing) {
    return (
      <form onSubmit={submit} className={styles.form}>
        <label className={styles.reflectionField}>
          Your reflection
          <textarea
            rows={6}
            value={content}
            maxLength={TEXT_LIMITS.content}
            disabled={pending}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="actions">
          <button className="button" disabled={pending}>
            {pending ? "Saving…" : "Save reflection"}
          </button>
          {saved && (
            <button
              className="button secondary"
              type="button"
              disabled={pending}
              onClick={cancel}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <p className={styles.writtenText}>{saved.content}</p>
      <p className={styles.reflectionMeta}>
        Written {formatDateTime(saved.createdAt)} · Updated{" "}
        {formatDateTime(saved.updatedAt)}
      </p>
      <button className="button secondary" type="button" onClick={startEditing}>
        Edit reflection
      </button>
    </>
  );
}

function ReflectionPanel({ id }) {
  const { data, status, error, retry } = useApiResource(getReflection, id);
  return (
    <section className={styles.reflection}>
      <p className={styles.reflectionLabel}>Now</p>
      <h2>Then vs Now</h2>
      <p>Write about what has changed since you wrote this letter.</p>
      {status === "loading" && (
        <LoadingState label="Loading your reflection…" />
      )}
      {status === "error" && (
        <ErrorState
          title="Could not load your reflection"
          error={error}
          onRetry={retry}
        />
      )}
      {status === "ready" && <ReflectionEditor id={id} reflection={data} />}
    </section>
  );
}

export { ReflectionPanel };
