/**
 * ==> only same-origin, root-relative paths are accepted as post-sign-in destinations
 * ==> protocol-relative (`//evil`) and absolute URLs fall back to the app home to prevent open redirects
 */
export function safeCallbackPath(candidate: string | string[] | undefined, fallback = "/app") {
  const value = Array.isArray(candidate) ? candidate[0] : candidate;

  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }

  return value;
}
