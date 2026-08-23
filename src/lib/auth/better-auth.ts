import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";

import { ApiError } from "@/lib/api/errors";
import {
  type GoogleCredentials,
  type MagicLinkConfiguration,
  readGoogleCredentials,
  readMagicLinkConfiguration,
} from "@/lib/auth/provider-availability";
import { getMongoClient } from "@/lib/db/mongodb";

export {
  type AuthProviderAvailability,
  getAuthProviderAvailability,
} from "@/lib/auth/provider-availability";

const productionUrl = "https://memoravoiceai.vercel.app";

interface CreateAuthOptions {
  baseURL: string;
  client: ReturnType<typeof getMongoClient>;
  dbName: string;
  google?: GoogleCredentials;
  magicLink?: MagicLinkConfiguration;
  secret: string;
}

function createMagicLinkSender({ apiKey, from }: MagicLinkConfiguration) {
  return async ({ email, url }: { email: string; url: string }) => {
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
      throw new ApiError(
        502,
        "EMAIL_DELIVERY_FAILED",
        "The sign-in email could not be sent right now.",
      );
    }
  };
}

function createAuthInstance({
  baseURL,
  client,
  dbName,
  google,
  magicLink: magicLinkConfiguration,
  secret,
}: CreateAuthOptions) {
  const developmentOrigins =
    process.env.NODE_ENV === "production"
      ? []
      : ["http://localhost:3000", "http://127.0.0.1:3000"];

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
    socialProviders: google ? { google } : undefined,
    trustedOrigins: Array.from(
      new Set([baseURL, productionUrl, ...developmentOrigins]),
    ),
    advanced: {
      cookiePrefix: "memoravoice",
      useSecureCookies: baseURL.startsWith("https://"),
    },
    onAPIError: {
      // ==> expected API errors (wrong password, rate limits) stay quiet; unexpected failures such as a
      // ==> rejected MongoDB connection are logged by name so the cause is visible in the deployment logs
      onError(error) {
        if (isAPIError(error)) {
          return;
        }

        const name =
          error && typeof error === "object" && "name" in error
            ? String(error.name)
            : "Error";
        const message =
          error && typeof error === "object" && "message" in error
            ? String(error.message)
            : String(error);

        console.error(`[auth] ${name}: ${message}`);
      },
    },
    plugins: [
      // ==> the magic-link endpoints only exist when email delivery is actually configured
      ...(magicLinkConfiguration
        ? [
            magicLink({
              expiresIn: 10 * 60,
              rateLimit: { max: 3, window: 60 },
              sendMagicLink: createMagicLinkSender(magicLinkConfiguration),
              storeToken: "hashed",
            }),
          ]
        : []),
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
    // ==> the user-facing message stays generic; operators find the missing variables in the README
    throw new ApiError(
      503,
      "AUTH_NOT_CONFIGURED",
      "Sign-in is not available yet because the account service has not been configured.",
    );
  }

  const client = getMongoClient();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "memoravoice";
  const google = readGoogleCredentials();
  const magicLinkConfiguration = readMagicLinkConfiguration();
  const signature = [
    process.env.MONGODB_URI,
    dbName,
    baseURL,
    secret,
    google?.clientId,
    google?.clientSecret,
    magicLinkConfiguration?.apiKey,
    magicLinkConfiguration?.from,
  ].join("|");

  if (authGlobal.memoravoiceAuth?.signature === signature) {
    return authGlobal.memoravoiceAuth.auth;
  }

  const auth = createAuthInstance({
    baseURL,
    client,
    dbName,
    google,
    magicLink: magicLinkConfiguration,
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
