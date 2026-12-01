import styles from "./Envelope.module.css";

function Envelope({
  colour = "cream",
  status = "sealed",
  opening = false,
  className,
}) {
  return (
    <div
      className={
        className ? `${styles.envelope} ${className}` : styles.envelope
      }
      data-envelope={colour || "cream"}
      data-status={status}
      data-opening={opening}
      aria-hidden="true"
    >
      <span className={styles.letter} />
      <span className={styles.pocket} />
      <span className={styles.flap} />
      <span className={styles.seal}>DT</span>
    </div>
  );
}

export { Envelope };
