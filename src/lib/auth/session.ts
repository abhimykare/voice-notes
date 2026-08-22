import { headers } from "next/headers";

import { getAuth, hasAuthConfiguration } from "@/lib/auth/better-auth";

export async function getServerSession() {
  if (!hasAuthConfiguration()) {
    return null;
  }

  return getAuth().api.getSession({ headers: await headers() });
}
