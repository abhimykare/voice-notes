import { Skeleton } from "@/components/ui/loader";

/** ==> a diary page is fetched per request, so its shape is held while it loads */
export default function DiaryDayLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Opening this diary page"
      className="app-canvas min-h-dvh px-4 py-5 text-foreground sm:px-7 sm:py-8 lg:px-10"
    >
      <div className="mx-auto w-full max-w-6xl">
        <Skeleton className="h-11 w-40" />
        <div className="premium-surface mt-8 rounded-3xl p-6 sm:p-10">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-4 h-10 w-3/4" />
          <Skeleton className="mt-4 h-5 w-full max-w-xl" />
          <div className="mt-9 space-y-6">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index}>
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-24 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Opening this diary page</span>
    </main>
  );
}
