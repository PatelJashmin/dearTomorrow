import { LetterForm } from "../components/letters/LetterForm.jsx";
import styles from "./Letters.module.css";

function ComposePage() {
  return (
    <section>
      <header className={styles.pageHeader}>
        <div>
          <h1>Write a Letter</h1>
          <p>What would you like your future self to remember about today?</p>
        </div>
      </header>
      <LetterForm />
    </section>
  );
}

export { ComposePage };
