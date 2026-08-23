/**
 * ==> folds memories saved before the diary rewrite into one page per local day
 * ==> entries written by the old flow have no `diaryDate`, so they show up as separate cards for the same day
 *
 * usage:
 *   node scripts/merge-legacy-diary-days.mjs --dry-run
 *   node scripts/merge-legacy-diary-days.mjs --timezone=Asia/Kolkata
 */
import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const timeZone =
  args.find((arg) => arg.startsWith("--timezone="))?.split("=")[1] ??
  Intl.DateTimeFormat().resolvedOptions().timeZone;

function readEnvFile(path) {
  try {
    return Object.fromEntries(
      readFileSync(path, "utf8")
        .split("\n")
        .filter((line) => line.trim() && !line.startsWith("#") && line.includes("="))
        .map((line) => {
          const separator = line.indexOf("=");
          return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
        }),
    );
  } catch {
    return {};
  }
}

const fileEnv = { ...readEnvFile(".env.production"), ...readEnvFile(".env.local") };
const uri = process.env.MONGODB_URI ?? fileEnv.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME ?? fileEnv.MONGODB_DB_NAME ?? "memoravoice";

if (!uri) {
  console.error("MONGODB_URI is required (set it in the environment or .env.local).");
  process.exit(1);
}

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  timeZone,
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  hour12: true,
  minute: "2-digit",
  timeZone,
});
const hourFormatter = new Intl.DateTimeFormat("en", {
  hour: "2-digit",
  hour12: false,
  timeZone,
});

function partOfDayFromHour(hour) {
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return hour < 21 ? "evening" : "night";
}

function toSection(document) {
  const recordedAt = new Date(document.recordedAt ?? document.createdAt);
  const body =
    String(document.refinedTranscript || document.rawTranscript || "").trim() ||
    String(document.summary || "").trim();

  return {
    body,
    partOfDay: partOfDayFromHour(Number(hourFormatter.format(recordedAt))),
    recordedAt,
    timeLabel: timeFormatter.format(recordedAt),
  };
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
await client.connect();

try {
  const memories = client.db(dbName).collection("memories");
  const legacy = await memories
    .find({ $or: [{ diaryDate: { $exists: false } }, { diaryDate: null }, { diaryDate: "" }] })
    .sort({ recordedAt: 1 })
    .toArray();

  if (legacy.length === 0) {
    console.log("Nothing to merge: every memory already belongs to a diary day.");
    process.exit(0);
  }

  console.log(
    `Found ${legacy.length} pre-diary ${legacy.length === 1 ? "entry" : "entries"} (time zone ${timeZone})${dryRun ? " — dry run" : ""}.`,
  );

  /** ==> group by owner and the local day the words were actually spoken */
  const groups = new Map();
  for (const document of legacy) {
    const recordedAt = new Date(document.recordedAt ?? document.createdAt);
    if (Number.isNaN(recordedAt.getTime())) {
      console.warn(`  skipping ${document._id}: no usable recordedAt`);
      continue;
    }

    const key = `${document.ownerId}::${dateFormatter.format(recordedAt)}`;
    groups.set(key, [...(groups.get(key) ?? []), document]);
  }

  let mergedDays = 0;
  let removed = 0;

  for (const [key, documents] of groups) {
    const [ownerId, diaryDate] = key.split("::");
    const existing = await memories.findOne({ diaryDate, ownerId });
    const target = existing ?? documents[0];
    const carriedOver = existing ? documents : documents.slice(1);
    const sections = [
      ...(target.sections ?? []),
      ...documents
        .filter((document) => existing || document !== target || !(target.sections ?? []).length)
        .map(toSection),
    ]
      .filter((section) => section.body)
      .sort((first, second) => {
        const firstTime = first.recordedAt?.getTime?.() ?? 0;
        const secondTime = second.recordedAt?.getTime?.() ?? 0;
        return firstTime - secondTime;
      })
      .map(({ body, partOfDay, timeLabel }) => ({ body, partOfDay, timeLabel }));

    const entries = [
      ...(target.entries ?? []),
      ...documents
        .filter((document) => document !== target || !(target.entries ?? []).length)
        .map((document) => {
          const section = toSection(document);
          return {
            partOfDay: section.partOfDay,
            rawTranscript: String(document.rawTranscript || document.refinedTranscript || ""),
            recordedAt: section.recordedAt,
            timeLabel: section.timeLabel,
          };
        }),
    ].sort((first, second) => first.recordedAt - second.recordedAt);

    console.log(
      `  ${diaryDate} — ${documents.length} legacy + ${existing ? "1 existing page" : "no page"} -> ${sections.length} sections`,
    );

    if (dryRun) {
      mergedDays += 1;
      removed += carriedOver.length;
      continue;
    }

    await memories.updateOne(
      { _id: target._id },
      {
        $set: {
          diaryDate,
          entries,
          refinedTranscript: sections
            .map((section) => `${section.timeLabel}\n${section.body}`)
            .join("\n\n"),
          sections,
        },
      },
    );

    if (carriedOver.length) {
      await memories.deleteMany({ _id: { $in: carriedOver.map((document) => document._id) } });
    }

    mergedDays += 1;
    removed += carriedOver.length;
  }

  console.log(
    `${dryRun ? "Would merge" : "Merged"} ${mergedDays} ${mergedDays === 1 ? "day" : "days"} and ${dryRun ? "would remove" : "removed"} ${removed} duplicate ${removed === 1 ? "record" : "records"}.`,
  );
} finally {
  await client.close();
}
