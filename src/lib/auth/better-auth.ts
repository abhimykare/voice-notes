import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";

import { ApiError } from "@/lib/api/errors";
import { getMongoClient } from "@/lib/db/mongodb";

const productionUrl = "https://memoravoiceai.vercel.app";

interface CreateAuthOptions {
  baseURL: string;
  client: ReturnType<typeof getMongoClient>;
  dbName: string;
  googleClientId?: string;
  googleClientSecret?: string;
  secret: string;
}

function createAuthInstance({
  baseURL,
  client,
  dbName,
  googleClientId,
  googleClientSecret,
  secret,
}: CreateAuthOptions) {
  const developmentOrigins =
    process.env.NODE_ENV === "production"
      ? []
      : ["http://localhost:3000", "http://127.0.0.1:3000"];
  const sendMagicLink = async ({
    email,
    url,
  }: {
    email: string;
    url: string;
  }) => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.AUTH_EMAIL_FROM?.trim();

    if (!apiKey || !from) {
      throw new ApiError(
        503,
        "EMAIL_NOT_CONFIGURED",
        "Magic-link email delivery is not configured.",
      );
    }

    const response = await fetch("https://api.resend.com/emails", {
      body: JSON.stringify({
        from,
        subject: "Your private MemoraVoice sign-in link",
        text: `Open your private MemoraVoice space: ${url}\n\nThis link expires soon and can only be used once.`,
        to: [email],
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (!response.ok) {
      throw new Error("Magic-link email delivery failed.");
    }
  };

  return betterAuth({
    appName: "MemoraVoice AI",
    baseURL,
    database: mongodbAdapter(client.db(dbName), {
      client,
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      maxPasswordLength: 128,
      minPasswordLength: 8,
    },
    rateLimit: {
      enabled: true,
      max: 30,
      window: 60,
    },
    secret,
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          }
        : undefined,
    trustedOrigins: Array.from(
      new Set([baseURL, productionUrl, ...developmentOrigins]),
    ),
    advanced: {
      cookiePrefix: "memoravoice",
      useSecureCookies: baseURL.startsWith("https://"),
    },
    plugins: [
      magicLink({
        expiresIn: 10 * 60,
        rateLimit: { max: 3, window: 60 },
        sendMagicLink,
        storeToken: "hashed",
      }),
      nextCookies(),
    ],
  });
}

interface AuthCache {
  auth: ReturnType<typeof createAuthInstance>;
  signature: string;
}

interface AuthGlobal {
  memoravoiceAuth?: AuthCache;
}

const authGlobal = globalThis as typeof globalThis & AuthGlobal;

export function hasAuthConfiguration() {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const baseURL = process.env.BETTER_AUTH_URL?.trim();

  return Boolean(
    process.env.MONGODB_URI?.trim() &&
      secret &&
      secret.length >= 32 &&
      baseURL &&
      URL.canParse(baseURL),
  );
}

export function getAuth() {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const baseURL = process.env.BETTER_AUTH_URL?.trim();

  if (!secret || secret.length < 32 || !baseURL || !URL.canParse(baseURL)) {
    throw new ApiError(
      503,
      "AUTH_NOT_CONFIGURED",
      "Authentication needs a database, public URL, and a secret of at least 32 characters.",
    );
  }

  const client = getMongoClient();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "memoravoice";
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const signature = [
    process.env.MONGODB_URI,
    dbName,
    baseURL,
    secret,
    googleClientId,
    googleClientSecret,
  ].join("|");

  if (authGlobal.memoravoiceAuth?.signature === signature) {
    return authGlobal.memoravoiceAuth.auth;
  }

  const auth = createAuthInstance({
    baseURL,
    client,
    dbName,
    googleClientId,
    googleClientSecret,
    secret,
  });

  authGlobal.memoravoiceAuth = { auth, signature };
  return auth;
}

export async function resolveBetterAuthActor(request: Request) {
  if (!hasAuthConfiguration()) {
    return null;
  }

  const session = await getAuth().api.getSession({ headers: request.headers });

  if (!session?.user.id) {
    return null;
  }

  return {
    mode: "authenticated" as const,
    userId: session.user.id,
  };
}
