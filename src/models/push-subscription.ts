import {
  type HydratedDocument,
  type Model,
  Schema,
  model,
  models,
} from "mongoose";

export interface PushSubscriptionRecord {
  auth: string;
  createdAt: Date;
  /** ==> the browser endpoint that receives the push; unique per device */
  endpoint: string;
  /** ==> set when a send fails permanently, so a dead device stops being retried */
  failedAt?: Date;
  /** ==> the last local date a reminder was delivered, so a device is never reminded twice in a day */
  lastRemindedOn?: string;
  ownerId: string;
  p256dh: string;
  /** ==> local clock time the writer wants to be nudged, in minutes past midnight */
  reminderMinutes: number;
  /** ==> the writer's IANA zone, so the nudge lands at their 10:30 PM and not the server's */
  timeZone: string;
  updatedAt: Date;
}

export type PushSubscriptionDocument = HydratedDocument<PushSubscriptionRecord>;

const pushSubscriptionSchema = new Schema<PushSubscriptionRecord>(
  {
    auth: { maxlength: 500, required: true, type: String },
    endpoint: { maxlength: 2_048, required: true, type: String, unique: true },
    failedAt: { type: Date },
    lastRemindedOn: { maxlength: 10, type: String },
    ownerId: { index: true, required: true, type: String },
    p256dh: { maxlength: 500, required: true, type: String },
    // ==> 22:30 by default, which is the nightly diary nudge
    reminderMinutes: { default: 22 * 60 + 30, max: 1_439, min: 0, type: Number },
    timeZone: { default: "UTC", maxlength: 64, required: true, type: String },
  },
  { collection: "push_subscriptions", timestamps: true, versionKey: false },
);

pushSubscriptionSchema.index({ ownerId: 1, endpoint: 1 });

export const PushSubscriptionModel =
  (models.PushSubscription as Model<PushSubscriptionRecord> | undefined) ??
  model<PushSubscriptionRecord>("PushSubscription", pushSubscriptionSchema);
