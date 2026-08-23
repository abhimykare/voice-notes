import { errorResponse } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  hasPushConfiguration,
  localDate,
  localMinutes,
  sendPush,
} from "@/lib/notifications/push";
import { MemoryModel } from "@/models/memory";
import { PushSubscriptionModel } from "@/models/push-subscription";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** ==> how far either side of the chosen time a run still counts, so an hourly cron never misses it */
const windowMinutes = 45;

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();

  // ==> without a secret the endpoint stays closed rather than open to the world
  if (!secret) {
    return false;
  }

  const header =
    request.headers.get("authorization") ?? request.headers.get("Authorization");

  return header === `Bearer ${secret}`;
}

/**
 * ==> nudges writers who have not written yet today, at their own local bedtime
 * ==> Vercel calls this on a schedule; each subscription is filtered by its own time zone
 */
export async function GET(request: Request) {
  try {
    if (!isAuthorized(request)) {
      return Response.json(
        { error: { code: "UNAUTHORIZED", message: "This endpoint requires the cron secret." } },
        { status: 401 },
      );
    }

    if (!hasPushConfiguration()) {
      return Response.json(
        { error: { code: "PUSH_NOT_CONFIGURED", message: "Reminders are not configured." } },
        { status: 503 },
      );
    }

    await connectToDatabase();

    const now = new Date();
    const subscriptions = await PushSubscriptionModel.find({
      failedAt: { $exists: false },
    })
      .limit(1_000)
      .exec();

    let considered = 0;
    let sent = 0;
    let skippedAlreadyWritten = 0;
    let removed = 0;

    for (const subscription of subscriptions) {
      const minutes = localMinutes(subscription.timeZone, now);
      const today = localDate(subscription.timeZone, now);

      if (minutes === undefined || !today) {
        continue;
      }

      // ==> only inside the writer's own reminder window, and never twice on the same day
      if (
        Math.abs(minutes - subscription.reminderMinutes) > windowMinutes ||
        subscription.lastRemindedOn === today
      ) {
        continue;
      }

      considered += 1;

      const alreadyWritten = await MemoryModel.exists({
        diaryDate: today,
        ownerId: subscription.ownerId,
      }).exec();

      if (alreadyWritten) {
        skippedAlreadyWritten += 1;
        subscription.lastRemindedOn = today;
        await subscription.save();
        continue;
      }

      const result = await sendPush(subscription, {
        body: "Take a minute and say how today went. Your diary is listening.",
        title: "Tonight's page is still empty",
        url: "/app?record=1",
      });

      if (result.delivered) {
        sent += 1;
        subscription.lastRemindedOn = today;
        await subscription.save();
        continue;
      }

      if (result.gone) {
        await subscription.deleteOne();
        removed += 1;
      }
    }

    return Response.json({
      data: {
        considered,
        removed,
        sent,
        skippedAlreadyWritten,
        subscriptions: subscriptions.length,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
