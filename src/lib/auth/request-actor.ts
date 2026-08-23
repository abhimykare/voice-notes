import { ApiError } from "@/lib/api/errors";

export interface RequestActor {
  mode: "authenticated" | "demo";
  userId: string;
}

export interface RequestActorResolver {
  resolve(request: Request): Promise<RequestActor | null>;
}

let requestActorResolver: RequestActorResolver | null = null;

export function configureRequestActorResolver(resolver: RequestActorResolver) {
  requestActorResolver = resolver;
}

export async function requireRequestActor(
  request: Request,
): Promise<RequestActor> {
  const actor = requestActorResolver
    ? await requestActorResolver.resolve(request)
    : await import("@/lib/auth/better-auth").then(({ resolveBetterAuthActor }) =>
        resolveBetterAuthActor(request),
      );

  if (actor) {
    return actor;
  }

  // ==> the demo auth bypass is a local development aid and is never honored in production builds
  if (
    process.env.MEMORAVOICE_DEMO_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    return {
      mode: "demo",
      userId: "memoravoice-demo-user",
    };
  }

  throw new ApiError(
    401,
    "AUTH_NOT_CONFIGURED",
    "Authentication is required and has not been configured.",
  );
}

export function isDemoDataEnabled() {
  if (process.env.MEMORAVOICE_DEMO_DATA === "true") {
    return true;
  }

  if (process.env.MEMORAVOICE_DEMO_DATA === "false") {
    return false;
  }

  return process.env.NODE_ENV === "development";
}
