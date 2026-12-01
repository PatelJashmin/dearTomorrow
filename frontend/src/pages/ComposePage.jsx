import { Link } from "react-router";

function ComposePage() {
  return (
    <section className="intro">
      <h1>Write a Letter</h1>
      <p>The letter editor is coming in the next phase.</p>
      <Link to="/vault">Visit the Letter Vault</Link>
    </section>
  );
}

export { ComposePage };
