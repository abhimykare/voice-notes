import { errorResponse } from "@/lib/api/errors";
import { getAuth } from "@/lib/auth/better-auth";

export const dynamic = "force-dynamic";

async function handleAuthRequest(request: Request) {
  try {
    return await getAuth().handler(request);
  } catch (error) {
    return errorResponse(error);
  }
}

export { handleAuthRequest as GET, handleAuthRequest as POST };
