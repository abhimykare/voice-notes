import { diaryEntryCreateSchema, diaryDateSchema } from "@/domain/diary";
import { composeDiaryEntry } from "@/lib/ai/gemini";
import {
  hourFromTimeLabel,
  partOfDayFromHour,
} from "@/domain/diary";
import { errorResponse, parseJsonBody } from "@/lib/api/errors";
import {
  checkRateLimit,
  getAiRateLimitOptions,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";
import { requireRequestActor } from "@/lib/auth/request-actor";
import {
  getDiaryDay,
  readDiaryDayContext,
  saveDiaryDay,
} from "@/lib/memories/repository";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const noStoreHeaders = { "Cache-Control": "private, no-store" };

/** ==> reads one local day's page, so the app can show what has already been written today */
export async function GET(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const url = new URL(request.url);
    const diaryDate = diaryDateSchema.parse(url.searchParams.get("date") ?? "");
    const day = await getDiaryDay(actor.userId, diaryDate);

    return Response.json(
      { data: day, meta: { diaryDate, exists: day !== null } },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * ==> folds one spoken session into the diary page for its local day
 * ==> the first session of a day writes the page; later sessions are merged into it as new layers
 */
export async function POST(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const rateLimit = checkRateLimit(
      request,
      getAiRateLimitOptions("diary-entry", actor.userId),
    );
    const input = await parseJsonBody(request, diaryEntryCreateSchema);
    const context = await readDiaryDayContext(actor.userId, input);

    if (context.alreadyStored) {
      return Response.json(
        { data: context.alreadyStored, meta: { merged: true, replayed: true } },
        { headers: { ...noStoreHeaders, ...rateLimitHeaders(rateLimit) } },
      );
    }

    const composition = await composeDiaryEntry({
      diaryDate: input.diaryDate,
      existing: context.existing,
      language: input.language,
      partOfDay: partOfDayFromHour(hourFromTimeLabel(input.timeLabel)),
      timeLabel: input.timeLabel,
      tone: input.tone,
      transcript: input.transcript,
    });
    const day = await saveDiaryDay(
      actor.userId,
      input,
      composition,
      context.existing?.sections ?? [],
    );

    return Response.json(
      {
        data: day,
        meta: { merged: context.existing !== undefined, replayed: false },
      },
      {
        headers: { ...noStoreHeaders, ...rateLimitHeaders(rateLimit) },
        status: context.existing ? 200 : 201,
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
