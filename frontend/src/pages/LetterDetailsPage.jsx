import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { StatusBadge } from "../components/StatusBadge.jsx";
import { ConfirmDialog } from "../components/common/ConfirmDialog.jsx";
import { FlashMessage } from "../components/common/FlashMessage.jsx";
import {
  ErrorState,
  LoadingState,
} from "../components/common/ResourceStates.jsx";
import { Countdown } from "../components/letters/Countdown.jsx";
import { Envelope } from "../components/letters/Envelope.jsx";
import { ReflectionPanel } from "../components/letters/ReflectionPanel.jsx";
import { useApiResource } from "../hooks/useApiResource.js";
import { deleteLetter, getLetterById, sealLetter } from "../services/api.js";
import { formatDateTime } from "../utils/date.js";
import { validateSeal } from "../utils/letter.js";
import styles from "./Letters.module.css";

function DraftActions({ letter, onChanged }) {
  const navigate = useNavigate();
  const [action, setAction] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [reviewRequired, setReviewRequired] = useState(false);
  const requestRef = useRef(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  function openSeal() {
    const problems = Object.values(validateSeal(letter));
    if (problems.length) {
      setError(problems.join(" "));
      return;
    }
    setError("");
    setAction("seal");
  }

  async function confirm() {
    if (requestRef.current) return;
    const request = new AbortController();
    requestRef.current = request;
    setPending(true);
    setError("");
    try {
      if (action === "seal") {
        await sealLetter(letter.id, { signal: request.signal });
        if (!request.signal.aborted) onChanged("Letter sealed.");
      } else {
        await deleteLetter(letter.id, { signal: request.signal });
        if (!request.signal.aborted)
          navigate("/vault", {
            replace: true,
            state: { notice: "Draft deleted." },
          });
      }
    } catch (failure) {
      if (request.signal.aborted) return;
      const details = (failure.errors ?? []).map((issue) => issue.message);
      setError([failure.message, ...details].join(" "));
      setAction("");
      if (
        failure.statusCode === 409 ||
        failure.statusCode === 404 ||
        failure.kind === "network" ||
        failure.kind === "response" ||
        failure.statusCode >= 500
      ) {
        setReviewRequired(true);
      }
    } finally {
      requestRef.current = null;
      if (!request.signal.aborted) setPending(false);
    }
  }

  return (
    <>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        {reviewRequired ? (
          <button className="button secondary" onClick={() => onChanged("")}>
            Reload letter
          </button>
        ) : (
          <>
            <Link
              className="button secondary"
              to={`/letters/${letter.id}/edit`}
            >
              Edit draft
            </Link>
            <button className="button" type="button" onClick={openSeal}>
              Seal letter
            </button>
            <button
              className="button destructive"
              type="button"
              onClick={() => {
                setError("");
                setAction("delete");
              }}
            >
              Delete draft
            </button>
          </>
        )}
      </div>
      {action === "seal" && (
        <ConfirmDialog
          title="Seal this letter?"
          confirmLabel="Seal letter"
          pending={pending}
          onCancel={() => setAction("")}
          onConfirm={confirm}
        >
          <p>
            Once sealed, this letter cannot be edited, deleted or opened until
            its selected unlock date.
          </p>
          <p>Unlocks {formatDateTime(letter.unlockAt)}.</p>
        </ConfirmDialog>
      )}
      {action === "delete" && (
        <ConfirmDialog
          title="Delete this draft?"
          confirmLabel="Delete draft"
          destructive
          pending={pending}
          onCancel={() => setAction("")}
          onConfirm={confirm}
        >
          <p>This will permanently remove the draft.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

function LetterDetail({ id }) {
  const resource = useApiResource(getLetterById, id);
  const [unlocked, setUnlocked] = useState(null);
  const [opened, setOpened] = useState(false);
  const paperTitleRef = useRef(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (opened) paperTitleRef.current?.focus({ preventScroll: true });
  }, [opened]);

  function refresh(message) {
    // Clear the current draft immediately after a successful seal, before reading again.
    setNotice(message);
    resource.retry();
  }

  if (resource.status === "loading")
    return <LoadingState label="Loading your letter…" />;
  if (resource.status === "error") {
    const title =
      resource.error.statusCode === 404
        ? "Letter not found"
        : "Could not load the letter";
    return (
      <ErrorState
        title={title}
        error={resource.error}
        onRetry={resource.retry}
      />
    );
  }

  const letter = unlocked ? unlocked.data : resource.data;
  const title = letter.title || "Untitled letter";
  const isDraft = letter.status === "draft";
  const isSealed = letter.status === "sealed";
  const isUnlocked = letter.status === "unlocked";
  const showPaper = isDraft || (isUnlocked && opened);

  return (
    <div className={styles.detail}>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      {isSealed && (
        <article className={styles.waiting}>
          <div
            className={styles.envelopeStage}
            data-envelope={letter.envelopeColor}
          >
            <Envelope colour={letter.envelopeColor} />
          </div>
          <div className={styles.waitingCopy}>
            <StatusBadge status={letter.status} />
            <h1>{title}</h1>
            <p>Your words are waiting for the day you chose.</p>
            <Countdown
              id={id}
              unlockAt={letter.unlockAt}
              serverTime={resource.serverTime}
              receivedAt={resource.receivedAt}
              onUnlocked={setUnlocked}
            />
            <LetterMetadata letter={letter} />
          </div>
        </article>
      )}

      {isUnlocked && (
        <section
          className={styles.opening}
          data-open={opened}
          aria-hidden={opened || undefined}
        >
          <div
            className={styles.envelopeStage}
            data-envelope={letter.envelopeColor}
          >
            <Envelope colour={letter.envelopeColor} opening={opened} />
          </div>
          {!opened && (
            <div className={styles.waitingCopy}>
              <StatusBadge status={letter.status} />
              <h1>{title}</h1>
              <p>Your letter is ready to read.</p>
              <button
                className="button"
                type="button"
                onClick={() => setOpened(true)}
              >
                Open Letter
              </button>
            </div>
          )}
        </section>
      )}

      {showPaper && (
        <article className={styles.paper} data-revealed={isUnlocked}>
          {isUnlocked && <p className={styles.paperLabel}>Then</p>}
          <header className={styles.paperHeader}>
            <h1 ref={paperTitleRef} tabIndex={isUnlocked ? -1 : undefined}>
              {title}
            </h1>
            <StatusBadge status={letter.status} />
          </header>
          <LetterMetadata letter={letter} />
          {letter.mood && (
            <p className={styles.mood}>
              Mood stamp <strong>{letter.mood}</strong>
            </p>
          )}
          {typeof letter.message === "string" && (
            <p className={styles.message}>{letter.message}</p>
          )}
          {isDraft && <DraftActions letter={letter} onChanged={refresh} />}
        </article>
      )}

      {isUnlocked && opened && <ReflectionPanel id={id} />}
    </div>
  );
}

function LetterMetadata({ letter }) {
  return (
    <dl className={styles.metadata}>
      <div>
        <dt>Created</dt>
        <dd>{formatDateTime(letter.createdAt)}</dd>
      </div>
      {letter.status === "draft" && (
        <div>
          <dt>Last modified</dt>
          <dd>{formatDateTime(letter.updatedAt)}</dd>
        </div>
      )}
      {letter.sealedAt && (
        <div>
          <dt>Sealed</dt>
          <dd>{formatDateTime(letter.sealedAt)}</dd>
        </div>
      )}
      {letter.unlockAt && (
        <div>
          <dt>Unlock date</dt>
          <dd>{formatDateTime(letter.unlockAt)}</dd>
        </div>
      )}
      {letter.category && (
        <div>
          <dt>Category</dt>
          <dd className={styles.capitalize}>{letter.category}</dd>
        </div>
      )}
      {letter.envelopeColor && (
        <div>
          <dt>Envelope colour</dt>
          <dd className={styles.capitalize}>{letter.envelopeColor}</dd>
        </div>
      )}
    </dl>
  );
}

function LetterDetailsPage() {
  const { id } = useParams();
  return (
    <>
      <Link className={styles.back} to="/vault">
        Back to Letter Vault
      </Link>
      <FlashMessage key={id} />
      <LetterDetail key={id} id={id} />
    </>
  );
}

export { LetterDetailsPage };
