import mongoose from "mongoose";

import { ApiError, ServiceConfigurationError } from "@/lib/api/errors";

interface MongooseCache {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  uri: string | null;
}

interface MongooseGlobal {
  memoravoiceMongoose?: MongooseCache;
}

const mongooseGlobal = globalThis as typeof globalThis & MongooseGlobal;

const cache = mongooseGlobal.memoravoiceMongoose ?? {
  connection: null,
  promise: null,
  uri: null,
};

mongooseGlobal.memoravoiceMongoose = cache;

export function hasDatabaseConfiguration() {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new ServiceConfigurationError("database");
  }

  if (cache.connection && cache.uri === uri) {
    return cache.connection;
  }

  if (!cache.promise || cache.uri !== uri) {
    cache.uri = uri;
    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      dbName: process.env.MONGODB_DB_NAME?.trim() || "memoravoice",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8_000,
    });
  }

  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch {
    cache.connection = null;
    cache.promise = null;
    throw new ApiError(
      503,
      "STORAGE_UNAVAILABLE",
      "Memory storage is temporarily unavailable.",
    );
  }
}
