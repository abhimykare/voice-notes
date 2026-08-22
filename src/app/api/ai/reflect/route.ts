import { reflectMemorySchema } from "@/domain/memory-validation";
import { reflectOnMemory } from "@/lib/ai/gemini";
import { errorResponse, parseJsonBody } from "@/lib/api/errors";
import {
  checkRateLimit,
  getAiRateLimitOptions,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";
import { requireRequestActor } from "@/lib/auth/request-actor";
import { getMemory } from "@/lib/memories/repository";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const rateLimit = checkRateLimit(
      request,
      getAiRateLimitOptions("ai-reflect", actor.userId),
    );
    const input = await parseJsonBody(request, reflectMemorySchema);
    const source = input.memoryId
      ? await getMemory(actor.userId, input.memoryId)
      : input.memory;

    const reflection = await reflectOnMemory({
      emotionTags: source?.emotionTags ?? [],
      mood: source?.mood ?? "neutral",
      prompt: input.prompt,
      refinedTranscript: source?.refinedTranscript ?? "",
      summary: source?.summary ?? "",
      title: source?.title ?? "Untitled memory",
    });

    return Response.json(
      { data: reflection },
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
