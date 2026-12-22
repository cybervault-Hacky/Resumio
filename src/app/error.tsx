"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70dvh] w-full max-w-xl flex-col items-start justify-center px-4 py-20">
      <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl">This page could not be loaded</h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">
        Something went wrong on our side. Your saved documents are not affected.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <ButtonLink href="/dashboard" variant="secondary">
          Go to dashboard
        </ButtonLink>
      </div>
    </main>
  );
}
