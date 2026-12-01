import { Link } from "react-router";

import { Envelope } from "../components/letters/Envelope.jsx";
import styles from "./HomePage.module.css";

const steps = [
  ["Write", "Put down what you want to remember."],
  ["Seal", "Choose the day you’ll read it."],
  ["Wait", "Let a little time pass."],
  ["Open", "Read what your past self wrote."],
  ["Reflect", "Notice what has changed."],
];

function HomePage() {
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>
            Some words are worth <em>waiting for.</em>
          </h1>
          <p>
            Write a letter to the person you’re becoming. Seal your thoughts,
            choose a date, and meet a little piece of your past when tomorrow
            arrives.
          </p>
          <div className="actions">
            <Link className="button" to="/compose">
              Write a Letter
            </Link>
            <Link className="button secondary" to="/vault">
              Visit Your Vault
            </Link>
          </div>
        </div>
        <div className={styles.stationery} aria-hidden="true">
          <div className={styles.note}>
            <span>Dear me,</span>
          </div>
          <Envelope
            colour="blush"
            status="sealed"
            className={styles.backEnvelope}
          />
          <Envelope
            colour="sage"
            status="sealed"
            className={styles.frontEnvelope}
          />
        </div>
      </section>

      <section className={styles.workflow} aria-labelledby="workflow-title">
        <h2 id="workflow-title">How it works</h2>
        <ol className={styles.steps}>
          {steps.map(([name, description]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.closing}>
        <h2>A little piece of today, saved for tomorrow.</h2>
        <Link to="/compose">Write your first letter</Link>
      </section>
    </>
  );
}

export { HomePage };
