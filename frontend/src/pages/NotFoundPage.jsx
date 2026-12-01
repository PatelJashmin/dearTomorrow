import { Link } from "react-router";

function NotFoundPage() {
  return (
    <section className="intro">
      <h1>Page not found</h1>
      <p>This address doesn’t match a page in Dear Tomorrow.</p>
      <Link to="/">Back to Home</Link>
    </section>
  );
}

export { NotFoundPage };
