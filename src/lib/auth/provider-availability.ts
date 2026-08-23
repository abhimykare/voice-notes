/**
 * ==> reads which optional sign-in methods are configured, without importing Better Auth or the database
 * ==> safe to use from the proxy, server components, and the auth factory alike
 */

export interface AuthProviderAvailability {
  /** ==> Google OAuth is offered only when both client credentials are configured on the server */
  google: boolean;
  /** ==> email sign-in links are offered only when a Resend key and verified sender are configured */
  magicLink: boolean;
}

export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
}

export interface MagicLinkConfiguration {
  apiKey: string;
  from: string;
}

export function readGoogleCredentials(): GoogleCredentials | undefined {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

export function readMagicLinkConfiguration(): MagicLinkConfiguration | undefined {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.AUTH_EMAIL_FROM?.trim();

  return apiKey && from ? { apiKey, from } : undefined;
}

/**
 * ==> tells the UI which optional sign-in methods are genuinely available
 * ==> a provider button is never rendered when the server cannot honor it
 */
export function getAuthProviderAvailability(): AuthProviderAvailability {
  return {
    google: Boolean(readGoogleCredentials()),
    magicLink: Boolean(readMagicLinkConfiguration()),
  };
}
