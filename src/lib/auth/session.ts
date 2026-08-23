import { headers } from "next/headers";

import { getAuth, hasAuthConfiguration } from "@/lib/auth/better-auth";

/**
 * ==> resolves the current Better Auth session for server components
 * ==> returns null when auth is not configured or the session store is unreachable, so pages degrade to the sign-in flow
 */
export async function getServerSession() {
  if (!hasAuthConfiguration()) {
    return null;
  }

  try {
    return await getAuth().api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
}
