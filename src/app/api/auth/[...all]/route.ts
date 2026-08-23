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

/**
 * ==> Better Auth answers unexpected internal failures (for example a rejected database connection) with an
 * ==> empty 500; give the client a readable message instead so the sign-in screen never shows a blank error
 */
async function withReadableFailure(response: Response) {
  if (response.status < 500) {
    return response;
  }

  const body = await response.clone().text();
  if (body.trim().startsWith("{")) {
    return response;
  }

  return Response.json(
    {
      code: "AUTH_SERVICE_ERROR",
      message:
        "The account service hit an unexpected error, most likely while reaching its database. Please try again in a moment.",
    },
    { headers: response.headers, status: response.status },
  );
}

async function handleAuthRequest(request: Request) {
  try {
    return await withReadableFailure(await getAuth().handler(request));
  } catch (error) {
    return authErrorResponse(error);
  }
}

export { handleAuthRequest as GET, handleAuthRequest as POST };
