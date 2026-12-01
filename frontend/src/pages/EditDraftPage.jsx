import { Link, useParams } from "react-router";

import {
  ErrorState,
  LoadingState,
} from "../components/common/ResourceStates.jsx";
import { LetterForm } from "../components/letters/LetterForm.jsx";
import { useApiResource } from "../hooks/useApiResource.js";
import { getLetterById } from "../services/api.js";
import styles from "./Letters.module.css";

function EditDraft({ id }) {
  const {
    data: letter,
    status,
    error,
    retry,
  } = useApiResource(getLetterById, id);
  const detailPath = "/letters/" + encodeURIComponent(id);

  if (status === "loading") return <LoadingState label="Loading your draft…" />;
  if (status === "error") {
    return (
      <ErrorState
        title="Could not load the draft"
        error={error}
        onRetry={retry}
      />
    );
  }
  if (letter.status !== "draft") {
    return (
      <>
        <p>Sealed and unlocked letters are read-only.</p>
        <Link to={detailPath}>Back to letter</Link>
      </>
    );
  }

  return <LetterForm letter={letter} cancelTo={detailPath} />;
}

function EditDraftPage() {
  const { id } = useParams();
  return (
    <section>
      <header className={styles.pageHeader}>
        <div>
          <h1>Edit Draft</h1>
          <p>Make any changes you want before sealing your letter.</p>
        </div>
      </header>
      <EditDraft id={id} key={id} />
    </section>
  );
}

export { EditDraftPage };
