import { ApiError } from "@/lib/api/errors";
import { getAuth } from "@/lib/auth/better-auth";

export const dynamic = "force-dynamic";

/**
 * ==> configuration failures are reported in Better Auth's own `{ code, message }` shape
 * ==> the auth client surfaces `error.message` directly, so users see why sign-in is unavailable
 */
function authErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return Response.json(
      { code: error.code, message: error.message },
      { status: error.status },
    );
  }

  return Response.json(
    {
      code: "AUTH_UNAVAILABLE",
      message: "Sign-in is temporarily unavailable. Please try again shortly.",
    },
    { status: 500 },
  );
}

async function handleAuthRequest(request: Request) {
  try {
    return await getAuth().handler(request);
  } catch (error) {
    return authErrorResponse(error);
  }
}

export { handleAuthRequest as GET, handleAuthRequest as POST };
