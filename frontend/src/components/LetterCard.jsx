import { Link } from "react-router";

import { formatDate } from "../utils/date.js";
import { Envelope } from "./letters/Envelope.jsx";
import { StatusBadge } from "./StatusBadge.jsx";
import styles from "./LetterCard.module.css";

function LetterCard({ letter }) {
  const { id, title, category, envelopeColor, createdAt, unlockAt, status } =
    letter;
  const unlockLabel = status === "unlocked" ? "Unlocked" : "Unlocks";

  return (
    <article className={styles.card} data-envelope={envelopeColor}>
      <div className={styles.preview}>
        <Envelope
          colour={envelopeColor}
          status={status}
          className={styles.envelope}
        />
      </div>
      <div className={styles.info}>
        <div className={styles.heading}>
          <h2>
            <Link to={`/letters/${id}`} className={styles.link}>
              {title || "Untitled letter"}
            </Link>
          </h2>
          <StatusBadge status={status} />
        </div>
        <p className={styles.category}>
          {category || "Uncategorized"}
          {envelopeColor && ` · ${envelopeColor} envelope`}
        </p>
        <p className={styles.dates}>
          Created {formatDate(createdAt)}
          {unlockAt && (
            <span>
              {unlockLabel} {formatDate(unlockAt)}
            </span>
          )}
        </p>
      </div>
    </article>
  );
}

export { LetterCard };
