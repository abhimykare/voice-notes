import webpush from "web-push";

import { ApiError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  PushSubscriptionModel,
  type PushSubscriptionDocument,
} from "@/models/push-subscription";

export interface PushCredentials {
  privateKey: string;
  publicKey: string;
  subject: string;
}

/** ==> reads the VAPID identity used to sign pushes; absent keys simply disable reminders */
export function readPushCredentials(): PushCredentials | undefined {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:hello@memoravoiceai.vercel.app";

  return publicKey && privateKey ? { privateKey, publicKey, subject } : undefined;
}

export function hasPushConfiguration() {
  return Boolean(readPushCredentials());
}

function configuredWebPush() {
  const credentials = readPushCredentials();

  if (!credentials) {
    throw new ApiError(
      503,
      "PUSH_NOT_CONFIGURED",
      "Reminders are not configured on this deployment.",
    );
  }

  webpush.setVapidDetails(
    credentials.subject,
    credentials.publicKey,
    credentials.privateKey,
  );

  return webpush;
}

/** ==> minutes past midnight in a given IANA zone, used to decide whose bedtime it is */
export function localMinutes(timeZone: string, now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en", {
      hour: "2-digit",
      hour12: false,
      minute: "2-digit",
      timeZone,
    }).formatToParts(now);
    const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");

    return (hour % 24) * 60 + minute;
  } catch {
    return undefined;
  }
}

/** ==> the local calendar day in a given zone, matching how diary pages are keyed */
export function localDate(timeZone: string, now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      day: "2-digit",
      month: "2-digit",
      timeZone,
      year: "numeric",
    }).format(now);
  } catch {
    return undefined;
  }
}

export interface SaveSubscriptionInput {
  auth: string;
  endpoint: string;
  ownerId: string;
  p256dh: string;
  reminderMinutes: number;
  timeZone: string;
}

export async function savePushSubscription(input: SaveSubscriptionInput) {
  await connectToDatabase();

  await PushSubscriptionModel.findOneAndUpdate(
    { endpoint: input.endpoint },
    {
      $set: {
        auth: input.auth,
        ownerId: input.ownerId,
        p256dh: input.p256dh,
        reminderMinutes: input.reminderMinutes,
        timeZone: input.timeZone,
      },
      $unset: { failedAt: "", lastRemindedOn: "" },
    },
    { new: true, runValidators: true, setDefaultsOnInsert: true, upsert: true },
  ).exec();
}

export async function removePushSubscription(ownerId: string, endpoint?: string) {
  await connectToDatabase();

  const result = await PushSubscriptionModel.deleteMany(
    endpoint ? { endpoint, ownerId } : { ownerId },
  ).exec();

  return result.deletedCount ?? 0;
}

export async function countPushSubscriptions(ownerId: string) {
  await connectToDatabase();

  return PushSubscriptionModel.countDocuments({ ownerId }).exec();
}

export interface ReminderPayload {
  body: string;
  title: string;
  url: string;
}

/**
 * ==> sends one push, and reports whether the device has gone for good
 * ==> 404 and 410 mean the browser dropped the subscription, so it is deleted rather than retried
 */
export async function sendPush(
  subscription: PushSubscriptionDocument,
  payload: ReminderPayload,
) {
  try {
    await configuredWebPush().sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { auth: subscription.auth, p256dh: subscription.p256dh },
      },
      JSON.stringify(payload),
      { TTL: 6 * 60 * 60 },
    );

    return { delivered: true, gone: false };
  } catch (error) {
    const status =
      typeof error === "object" && error !== null && "statusCode" in error
        ? Number((error as { statusCode: unknown }).statusCode)
        : undefined;
    const gone = status === 404 || status === 410;

    console.error(
      `[push] delivery failed (${status ?? "unknown"}) for ${subscription.endpoint.slice(0, 48)}…`,
    );

    return { delivered: false, gone };
  }
}
