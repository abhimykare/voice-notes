import { processTranscriptSchema } from "@/domain/memory-validation";
import { processTranscript } from "@/lib/ai/gemini";
import { errorResponse, parseJsonBody } from "@/lib/api/errors";
import {
  checkRateLimit,
  getAiRateLimitOptions,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";
import { requireRequestActor } from "@/lib/auth/request-actor";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const rateLimit = checkRateLimit(
      request,
      getAiRateLimitOptions("ai-process", actor.userId),
    );
    const input = await parseJsonBody(request, processTranscriptSchema);
    const content = await processTranscript(input);

    return Response.json(
      { data: content },
      {
        headers: {
          "Cache-Control": "private, no-store",
          ...rateLimitHeaders(rateLimit),
        },
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
