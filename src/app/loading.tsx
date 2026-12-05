export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-screen items-center justify-center">
      <div
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"
      />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
