import { Link } from "react-router";

function HomePage() {
  return (
    <section className="intro">
      <h1>Dear Tomorrow</h1>
      <p>A little piece of today, saved for tomorrow.</p>
      <p>
        Write a letter to your future self, seal it for a date you choose, and
        come back to read it when that day arrives.
      </p>
      <div className="actions">
        <Link className="button" to="/compose">
          Write a Letter
        </Link>
        <Link className="button secondary" to="/vault">
          Visit the Letter Vault
        </Link>
      </div>
      <section>
        <h2>How it works</h2>
        <ol>
          <li>Write your thoughts and memories.</li>
          <li>Seal your letter for a date you choose.</li>
          <li>Wait until the unlock date arrives.</li>
          <li>Open and read your original letter.</li>
          <li>Reflect on what has changed.</li>
        </ol>
      </section>
    </section>
  );
}

export { HomePage };
