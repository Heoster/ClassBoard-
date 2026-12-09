"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="status-page">
          <h1>Something went wrong</h1>
          <p>The app could not finish that action. Check your saved work before continuing.</p>
          <button className="btn btn-primary" type="button" onClick={reset}>Try again</button>
    </main>
  );
}
