import { Link } from "react-router";

import { formatDate } from "../utils/date.js";
import { StatusBadge } from "./StatusBadge.jsx";
import styles from "./LetterCard.module.css";

function LetterCard({ letter }) {
  const { id, title, category, envelopeColor, unlockAt, status } = letter;
  return (
    <article className={styles.card} data-envelope={envelopeColor}>
      <div className={styles.heading}>
        <h2>
          <Link to={`/letters/${id}`}>{title || "Untitled letter"}</Link>
        </h2>
        <StatusBadge status={status} />
      </div>
      {category && <p className={styles.category}>{category}</p>}
      <p>
        {unlockAt && <span>Unlocks </span>}
        {formatDate(unlockAt)}
      </p>
    </article>
  );
}

export { LetterCard };
