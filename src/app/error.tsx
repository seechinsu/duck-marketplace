'use client';

import { useEffect } from 'react';
import Link from 'next/link';

type ErrorPageProps = { error: Error & { digest?: string }; reset: () => void };

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-semibold text-red-700 uppercase">Error</p>
      <h1 className="mt-2 text-3xl font-bold text-gray-900">Something went wrong</h1>
      <p className="mt-4 text-gray-600">An unexpected error occurred while loading this page.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Back to Home
        </Link>
      </div>
    </main>
  );
}
