import { MongoClient } from "mongodb";

import { ApiError } from "@/lib/api/errors";

interface MongoClientCache {
  client: MongoClient;
  uri: string;
}

interface MongoClientGlobal {
  memoravoiceMongoClient?: MongoClientCache;
}

const mongoGlobal = globalThis as typeof globalThis & MongoClientGlobal;

export function getMongoClient() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new ApiError(
      503,
      "DATABASE_NOT_CONFIGURED",
      "Memory storage is not configured.",
    );
  }

  if (mongoGlobal.memoravoiceMongoClient?.uri === uri) {
    return mongoGlobal.memoravoiceMongoClient.client;
  }

  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8_000,
  });

  mongoGlobal.memoravoiceMongoClient = { client, uri };
  return client;
}
