import { Link } from "react-router";

function NotFoundPage() {
  return (
    <main className="not-found">
      <h1>404</h1>
      <h2>Page not found</h2>
      <p>The page you are looking for does not exist.</p>
      <Link to="/">Return to homepage</Link>
    </main>
  );
}

export default NotFoundPage;
