import { memoryUpdateSchema } from "@/domain/memory-validation";
import { ApiError, errorResponse, parseJsonBody } from "@/lib/api/errors";
import {
  isDemoDataEnabled,
  requireRequestActor,
} from "@/lib/auth/request-actor";
import { hasDatabaseConfiguration } from "@/lib/db/mongoose";
import { findDemoMemory } from "@/lib/memories/demo-memories";
import {
  deleteMemory,
  getMemory,
  updateMemory,
} from "@/lib/memories/repository";

export const dynamic = "force-dynamic";

const noStoreHeaders = { "Cache-Control": "private, no-store" };

interface MemoryRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: MemoryRouteContext) {
  try {
    const { id } = await context.params;

    if (!hasDatabaseConfiguration() && isDemoDataEnabled()) {
      const memory = findDemoMemory(id);

      if (!memory) {
        throw new ApiError(404, "MEMORY_NOT_FOUND", "Memory not found.");
      }

      return Response.json(
        { data: memory, meta: { source: "demo" } },
        { headers: noStoreHeaders },
      );
    }

    const actor = await requireRequestActor(request);
    const memory = await getMemory(actor.userId, id);

    return Response.json(
      { data: memory, meta: { source: "database" } },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: MemoryRouteContext) {
  try {
    const actor = await requireRequestActor(request);
    const { id } = await context.params;
    const input = await parseJsonBody(request, memoryUpdateSchema);
    const memory = await updateMemory(actor.userId, id, input);

    return Response.json({ data: memory }, { headers: noStoreHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: MemoryRouteContext) {
  try {
    const actor = await requireRequestActor(request);
    const { id } = await context.params;

    await deleteMemory(actor.userId, id);

    return new Response(null, { headers: noStoreHeaders, status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
