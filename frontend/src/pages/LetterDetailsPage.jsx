import { useCallback } from "react";
import { Link, useParams } from "react-router";

import { StatusBadge } from "../components/StatusBadge.jsx";
import {
  ErrorState,
  LoadingState,
} from "../components/common/ResourceStates.jsx";
import { useApiResource } from "../hooks/useApiResource.js";
import { getLetterById } from "../services/api.js";
import { formatDate } from "../utils/date.js";
import styles from "./Letters.module.css";

function LetterDetail({ id }) {
  const load = useCallback((options) => getLetterById(id, options), [id]);
  const { data: letter, status, error, retry } = useApiResource(load);

  if (status === "loading")
    return (
      <>
        <h1>Letter Details</h1>
        <LoadingState label="Loading your letter…" />
      </>
    );
  if (status === "error")
    return (
      <>
        <h1>Letter Details</h1>
        <ErrorState
          title={
            error.statusCode === 404
              ? "Letter not found"
              : "Could not load the letter"
          }
          error={error}
          onRetry={retry}
        />
      </>
    );

  const readable = letter.status === "draft" || letter.status === "unlocked";
  return (
    <article className={styles.detail}>
      <h1>{letter.title || "Untitled letter"}</h1>
      <div>
        <StatusBadge status={letter.status} />
      </div>
      <dl className={styles.metadata}>
        <div>
          <dt>Created</dt>
          <dd>{formatDate(letter.createdAt)}</dd>
        </div>
        <div>
          <dt>Unlock date</dt>
          <dd>{formatDate(letter.unlockAt)}</dd>
        </div>
        {letter.category && (
          <div>
            <dt>Category</dt>
            <dd>{letter.category}</dd>
          </div>
        )}
        {readable && letter.mood && (
          <div>
            <dt>Mood</dt>
            <dd>{letter.mood}</dd>
          </div>
        )}
      </dl>
      {letter.status === "sealed" && (
        <p>This letter will be available on its unlock date.</p>
      )}
      {readable && typeof letter.message === "string" && (
        <p className={styles.message}>{letter.message}</p>
      )}
    </article>
  );
}

function LetterDetailsPage() {
  const { id } = useParams();
  return (
    <>
      <Link className={styles.back} to="/vault">
        Back to Letter Vault
      </Link>
      <LetterDetail key={id} id={id} />
    </>
  );
}

export { LetterDetailsPage };
