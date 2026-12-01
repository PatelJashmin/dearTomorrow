import { useState } from "react";
import { Link } from "react-router";

import { LetterCard } from "../components/LetterCard.jsx";
import { FlashMessage } from "../components/common/FlashMessage.jsx";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/ResourceStates.jsx";
import { CATEGORIES, STATUS_LABELS } from "../constants/letterOptions.js";
import { useApiResource } from "../hooks/useApiResource.js";
import { getLetters } from "../services/api.js";
import { filterLetters } from "../utils/letter.js";
import styles from "./Letters.module.css";

const defaultFilters = { search: "", status: "", category: "", sort: "newest" };

function VaultPage() {
  const [filters, setFilters] = useState(defaultFilters);
  const {
    data: letters,
    status,
    error,
    retry,
  } = useApiResource(getLetters, undefined, true);

  function changeFilter(event) {
    const { name, value } = event.target;
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  let content;
  if (status === "loading")
    content = <LoadingState label="Loading your letters…" />;
  if (status === "error") {
    content = (
      <ErrorState
        title="Could not load your letters"
        error={error}
        onRetry={retry}
      />
    );
  }
  if (status === "ready") {
    if (letters.length === 0) {
      content = (
        <EmptyState title="Your vault is empty">
          <Link to="/compose">Write your first letter</Link>
        </EmptyState>
      );
    } else {
      const visibleLetters = filterLetters(letters, filters);
      const counts = { draft: 0, sealed: 0, unlocked: 0 };
      for (const letter of letters) counts[letter.status] += 1;
      content = (
        <>
          <dl className={styles.counts}>
            <div>
              <dt>All letters</dt>
              <dd>{letters.length}</dd>
            </div>
            <div>
              <dt>Drafts</dt>
              <dd>{counts.draft}</dd>
            </div>
            <div>
              <dt>Sealed</dt>
              <dd>{counts.sealed}</dd>
            </div>
            <div>
              <dt>Unlocked</dt>
              <dd>{counts.unlocked}</dd>
            </div>
          </dl>
          <div className={styles.filters}>
            <label>
              Search by title
              <input
                type="search"
                name="search"
                value={filters.search}
                onChange={changeFilter}
              />
            </label>
            <label>
              Status
              <select
                name="status"
                value={filters.status}
                onChange={changeFilter}
              >
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select
                name="category"
                value={filters.category}
                onChange={changeFilter}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category[0].toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select name="sort" value={filters.sort} onChange={changeFilter}>
                <option value="newest">Recently created</option>
                <option value="oldest">Oldest first</option>
                <option value="unlock">Soonest unlock</option>
              </select>
            </label>
          </div>
          {visibleLetters.length === 0 ? (
            <EmptyState title="No letters match your filters">
              <button
                className="button secondary"
                onClick={() => setFilters(defaultFilters)}
              >
                Clear filters
              </button>
            </EmptyState>
          ) : (
            <ul className={styles.letters}>
              {visibleLetters.map((letter) => (
                <li key={letter.id}>
                  <LetterCard letter={letter} />
                </li>
              ))}
            </ul>
          )}
        </>
      );
    }
  }

  return (
    <section>
      <header className={styles.pageHeader}>
        <div>
          <h1>Letter Vault</h1>
          <p>
            Find the letters you’ve written and see when they’re ready to open.
          </p>
        </div>
        <Link className="button" to="/compose">
          Write a Letter
        </Link>
      </header>
      <FlashMessage />
      {content}
    </section>
  );
}

export { VaultPage };
