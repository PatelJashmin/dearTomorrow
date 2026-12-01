import styles from "./Layout.module.css";

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.bar}>
        <strong className={styles.brand}>Dear Tomorrow</strong>
        <span>A little piece of today, saved for tomorrow.</span>
      </div>
    </footer>
  );
}

export { Footer };
