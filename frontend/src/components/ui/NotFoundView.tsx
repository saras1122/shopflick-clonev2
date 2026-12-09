import Link from "next/link";

/** The branded 404 (F3-AC7), also shown for an unknown product (F2-AC19). */
export function NotFoundView({ title = "Page not found", message = "The page you are looking for does not exist or has moved." }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <p className="font-display text-6xl font-bold text-brand" aria-hidden="true">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold">{title}</h1>
      <p className="mt-4 text-muted">{message}</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink">
        Go to the home page
      </Link>
    </section>
  );
}
