"use client";

import "./globals.css";

/** Shown only when the root layout itself fails, so it cannot rely on shared components. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body>
        <title>Something went wrong | Resumio</title>
        <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center px-4">
          <h1 className="text-3xl font-bold">Resumio could not be loaded</h1>
          <p className="mt-3 text-lg text-muted">Please try again in a moment.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 h-11 rounded-lg bg-primary px-4 font-semibold text-white"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
