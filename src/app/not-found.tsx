import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-gl max-w-xl py-16 text-center">
      <h1>Page not found</h1>
      <p className="mt-2 text-ink-soft">The page you are looking for does not exist or has moved.</p>
      <Link href="/" className="btn-primary mt-6">Go to homepage</Link>
    </div>
  );
}
