import { z } from "zod";

import { errorResponse, parseJsonBody } from "@/lib/api/errors";
import { requireRequestActor } from "@/lib/auth/request-actor";
import {
  countPushSubscriptions,
  hasPushConfiguration,
  removePushSubscription,
  savePushSubscription,
} from "@/lib/notifications/push";

export const dynamic = "force-dynamic";

const noStoreHeaders = { "Cache-Control": "private, no-store" };

const subscribeSchema = z
  .object({
    auth: z.string().trim().min(1).max(500),
    endpoint: z.url().max(2_048),
    p256dh: z.string().trim().min(1).max(500),
    /** ==> minutes past midnight in the writer's own zone; defaults to 10:30 PM */
    reminderMinutes: z.number().int().min(0).max(1_439).default(22 * 60 + 30),
    timeZone: z.string().trim().min(1).max(64),
  })
  .strict();

/** ==> tells the settings screen whether reminders are available and already switched on */
export async function GET(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const configured = hasPushConfiguration();

    return Response.json(
      {
        data: {
          configured,
          subscriptions: configured ? await countPushSubscriptions(actor.userId) : 0,
        },
      },
      { headers: noStoreHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const input = await parseJsonBody(request, subscribeSchema);

    await savePushSubscription({ ...input, ownerId: actor.userId });

    return Response.json(
      { data: { subscribed: true } },
      { headers: noStoreHeaders, status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const actor = await requireRequestActor(request);
    const endpoint = new URL(request.url).searchParams.get("endpoint") ?? undefined;
    const removed = await removePushSubscription(actor.userId, endpoint);

    return Response.json({ data: { removed } }, { headers: noStoreHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
