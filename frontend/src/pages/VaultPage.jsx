import { Link } from "react-router";

import { LetterCard } from "../components/LetterCard.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/ResourceStates.jsx";
import { useApiResource } from "../hooks/useApiResource.js";
import { getLetters } from "../services/api.js";
import styles from "./Letters.module.css";

function VaultPage() {
  const { data: letters, status, error, retry } = useApiResource(getLetters);

  return (
    <section>
      <h1>Letter Vault</h1>
      {status === "loading" && <LoadingState label="Loading your letters…" />}
      {status === "error" && (
        <ErrorState
          title="Could not load your letters"
          error={error}
          onRetry={retry}
        />
      )}
      {status === "ready" &&
        (letters.length === 0 ? (
          <EmptyState title="Your vault is empty">
            <Link to="/compose">Write your first letter</Link>
          </EmptyState>
        ) : (
          <ul className={styles.letters}>
            {letters.map((letter) => (
              <li key={letter.id}>
                <LetterCard letter={letter} />
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

export { VaultPage };
