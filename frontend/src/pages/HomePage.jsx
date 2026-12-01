import { Link } from "react-router";

function HomePage() {
  return (
    <section className="intro">
      <h1>Dear Tomorrow</h1>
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
    </section>
  );
}

export { HomePage };
