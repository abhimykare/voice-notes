interface LoaderProps {
  className?: string;
  /** ==> announced to screen readers while the surrounding region is busy */
  label?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "size-5 border-2",
  md: "size-8 border-[3px]",
  lg: "size-14 border-4",
} as const;

/** ==> the shared brand spinner; a plain CSS ring so it costs no JavaScript and honours reduced motion */
export function Loader({ className, label, size = "md" }: LoaderProps) {
  return (
    <span
      aria-hidden={label ? undefined : "true"}
      aria-label={label}
      className={`inline-block shrink-0 animate-spin rounded-full border-accent/25 border-t-accent ${sizeClasses[size]} ${className ?? ""}`}
      role={label ? "status" : undefined}
    />
  );
}

interface VoiceWaveLoaderProps {
  className?: string;
}

/** ==> a small equaliser used while the app is listening to or writing up a recording */
export function VoiceWaveLoader({ className }: VoiceWaveLoaderProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-1 ${className ?? ""}`}
    >
      {[0, 1, 2, 3, 4].map((bar) => (
        <span
          className="voice-wave-bar w-1.5 rounded-full bg-current"
          key={bar}
          style={{ animationDelay: `${bar * 0.12}s` }}
        />
      ))}
    </span>
  );
}

interface SkeletonProps {
  className?: string;
}

/** ==> a neutral placeholder block for content that is still loading */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-xl bg-surface-muted ${className ?? ""}`}
    />
  );
}
