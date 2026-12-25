"use client";
/** Shown instead of a blank screen when a page fails; the person can retry without losing the address. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <p className="max-w-sm text-slate-600">Please try again. If it keeps happening, reload the page or call 077 457 8474.</p>
      <div className="flex gap-3 font-bold"><button onClick={reset} className="rounded-xl bg-brand-red px-5 py-3 text-white">Try again</button><button onClick={() => location.reload()} className="rounded-xl border bg-white px-5 py-3">Reload page</button></div>
    </main>
  );
}
