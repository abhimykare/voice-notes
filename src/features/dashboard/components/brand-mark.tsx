import { AudioLines } from "lucide-react";

interface BrandMarkProps {
  compact?: boolean;
  inverse?: boolean;
  onLight?: boolean;
}

export function BrandMark({
  compact = false,
  inverse = false,
  onLight = false,
}: BrandMarkProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-contrast sm:size-10">
        <AudioLines size={19} strokeWidth={2} />
      </span>
      {compact ? null : (
        <span
          className={`display-heading hidden truncate text-[0.96rem] font-semibold tracking-[-0.04em] min-[360px]:inline sm:text-[1.02rem] ${inverse ? "text-white" : onLight ? "text-[#14151c]" : "text-foreground"}`}
        >
          MemoraVoice{" "}
          <span className={`font-medium ${inverse ? "text-[#a99cff]" : onLight ? "text-[#5342b8]" : "text-accent"}`}>
            AI
          </span>
        </span>
      )}
    </span>
  );
}
