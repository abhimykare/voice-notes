import { Skeleton } from "@/components/ui/loader";

/** ==> shown while the signed-in diary shell is fetched, so navigation never lands on a blank screen */
export default function AppLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Opening your diary"
      className="app-canvas min-h-dvh px-5 py-8 text-foreground sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-6xl">
        <Skeleton className="h-12 w-44" />
        <Skeleton className="mt-10 h-[18rem] w-full rounded-3xl" />
        <div className="mt-4 grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton className="h-20 rounded-2xl" key={index} />
          ))}
        </div>
        <Skeleton className="mt-10 h-6 w-40" />
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, index) => (
            <Skeleton className="h-52 rounded-2xl" key={index} />
          ))}
        </div>
      </div>
      <span className="sr-only">Opening your diary</span>
    </main>
  );
}
