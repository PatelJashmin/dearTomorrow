import { Link, useParams } from "react-router";

function EditDraftPage() {
  const { id } = useParams();

  return (
    <section className="intro">
      <h1>Edit Draft</h1>
      <p>The draft editor is coming in the next phase.</p>
      <Link to={`/letters/${encodeURIComponent(id)}`}>Back to letter</Link>
    </section>
  );
}

export { EditDraftPage };
