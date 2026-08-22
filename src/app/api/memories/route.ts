import { memoryCreateSchema, memoryListQuerySchema } from "@/domain/memory-validation";
import { errorResponse, parseJsonBody } from "@/lib/api/errors";
import {
  isDemoDataEnabled,
  requireRequestActor,
} from "@/lib/auth/request-actor";
import { hasDatabaseConfiguration } from "@/lib/db/mongoose";
import { listDemoMemories } from "@/lib/memories/demo-memories";
import { createMemory, listMemories } from "@/lib/memories/repository";

export const dynamic = "force-dynamic";

const noStoreHeaders = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = memoryListQuerySchema.parse(
      Object.fromEntries(url.searchParams.entries()),
    );

    if (!hasDatabaseConfiguration() && isDemoDataEnabled()) {
      return Response.json(
        {
          data: listDemoMemories(query),
          meta: { source: "demo" },
        },
        { headers: noStoreHeaders },
      );
    }

    const actor = await requireRequestActor(request);
    const memories = await listMemories(actor.userId, query);

    return Response.json(
      { data: memories, meta: { source: "database" } },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const input = await parseJsonBody(request, memoryCreateSchema);
    const memory = await createMemory(actor.userId, input);

    return Response.json(
      { data: memory },
      { headers: noStoreHeaders, status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
