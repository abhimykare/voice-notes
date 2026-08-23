import { Sunrise, Sun, Sunset, Moon } from "lucide-react";

import type { PartOfDay } from "@/domain/diary";

export interface DiaryPageLike {
  sections: { body: string; partOfDay: string; timeLabel: string }[];
  summary?: string;
  title: string;
}

const partOfDayMeta: Record<PartOfDay, { icon: typeof Sun; label: string }> = {
  morning: { icon: Sunrise, label: "Morning" },
  afternoon: { icon: Sun, label: "Afternoon" },
  evening: { icon: Sunset, label: "Evening" },
  night: { icon: Moon, label: "Night" },
};

function readPartOfDay(value: string): PartOfDay {
  return value in partOfDayMeta ? (value as PartOfDay) : "morning";
}

interface DiaryPageViewProps {
  className?: string;
  /** ==> shown above the title, for example "Sunday, 23 August" */
  dateLabel?: string;
  page: DiaryPageLike;
  titleId?: string;
  /** ==> "sheet" draws the page on ruled paper, for a day opened on its own */
  variant?: "plain" | "sheet";
}

/**
 * ==> renders a day's diary page: one titled entry with a section per spoken session
 * ==> a Server Component, so a saved page needs no client JavaScript to read
 */
export function DiaryPageView({
  className,
  dateLabel,
  page,
  titleId,
  variant = "plain",
}: DiaryPageViewProps) {
  const isSheet = variant === "sheet";

  return (
    <article
      className={`diary-page ${isSheet ? "diary-sheet px-5 py-7 sm:px-10 sm:py-10" : ""} ${className ?? ""}`}
    >
      {dateLabel ? (
        <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
          {dateLabel}
        </p>
      ) : null}
      <h2
        className="display-heading mt-2 text-3xl leading-[1.1] font-semibold text-foreground sm:text-4xl"
        id={titleId}
      >
        {page.title}
      </h2>
      {page.summary ? (
        <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
          {page.summary}
        </p>
      ) : null}

      <div className={`mt-7 space-y-7 ${isSheet ? "sm:pl-6" : ""}`}>
        {page.sections.map((section, index) => {
          const meta = partOfDayMeta[readPartOfDay(section.partOfDay)];
          const Icon = meta.icon;

          return (
            <section
              className="relative border-l-2 border-accent/20 pl-5 sm:pl-6"
              key={`${section.timeLabel}-${index}`}
            >
              <span
                aria-hidden="true"
                className="absolute top-1 -left-[9px] grid size-4 place-items-center rounded-full bg-accent text-accent-contrast"
              >
                <Icon size={10} />
              </span>
              <h3 className="flex flex-wrap items-baseline gap-x-2 text-xs font-bold tracking-[0.12em] text-muted uppercase">
                {meta.label}
                <span className="text-[0.7rem] font-semibold tracking-normal text-muted-strong normal-case">
                  {section.timeLabel}
                </span>
              </h3>
              {section.body.split(/\n{2,}/).map((paragraph, paragraphIndex) => (
                <p
                  className="mt-3 text-base leading-8 text-foreground/90 whitespace-pre-line"
                  key={paragraphIndex}
                >
                  {paragraph}
                </p>
              ))}
            </section>
          );
        })}
      </div>
    </article>
  );
}
