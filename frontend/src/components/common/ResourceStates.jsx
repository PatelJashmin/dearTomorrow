import styles from "./ResourceStates.module.css";

function LoadingState({ label }) {
  return (
    <div className={styles.state} role="status">
      <p>{label}</p>
      <div className={styles.skeleton} aria-hidden="true" />
    </div>
  );
}

function EmptyState({ title, children }) {
  return (
    <section className={styles.state}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function ErrorState({ title, error, onRetry }) {
  return (
    <section className={styles.state}>
      <div role="alert">
        <h2>{title}</h2>
        <p>{error.message}</p>
      </div>
      <button className="button secondary" type="button" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}

export { EmptyState, ErrorState, LoadingState };
