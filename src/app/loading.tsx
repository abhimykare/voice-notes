export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading MemoraVoice AI"
      className="app-canvas min-h-dvh px-5 py-8 text-foreground sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-6xl animate-pulse">
        <div className="h-12 w-44 rounded-xl bg-surface-muted" />
        <div className="mt-12 h-5 w-32 rounded-full bg-accent-soft" />
        <div className="mt-4 h-12 w-full max-w-xl rounded-xl bg-surface-muted" />
        <div className="mt-3 h-5 w-full max-w-md rounded-full bg-surface-muted" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="h-56 rounded-2xl border border-border bg-surface-raised shadow-card"
              key={index}
            />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading your memories</span>
    </main>
  );
}
