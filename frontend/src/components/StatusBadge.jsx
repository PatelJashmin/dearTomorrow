import { STATUS_LABELS } from "../constants/letterOptions.js";
import styles from "./LetterCard.module.css";

function StatusBadge({ status }) {
  return (
    <span className={styles.badge} data-status={status}>
      {STATUS_LABELS[status] ?? "Unknown"}
    </span>
  );
}

export { StatusBadge };
