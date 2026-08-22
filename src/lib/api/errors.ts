import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  readonly code: string;
  readonly details?: unknown;
  readonly status: number;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ServiceConfigurationError extends ApiError {
  constructor(service: "database" | "gemini") {
    super(
      503,
      `${service.toUpperCase()}_NOT_CONFIGURED`,
      `${service === "database" ? "Memory storage" : "AI processing"} is not configured.`,
    );
    this.name = "ServiceConfigurationError";
  }
}

const validationDetails = (error: ZodError) =>
  error.issues.map((issue) => ({
    message: issue.message,
    path: issue.path.join("."),
  }));

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    const retryAfter =
      error.code === "RATE_LIMITED" &&
      typeof error.details === "object" &&
      error.details !== null &&
      "retryAfterSeconds" in error.details
        ? String(error.details.retryAfterSeconds)
        : undefined;

    return Response.json(
      {
        error: {
          code: error.code,
          details: error.details,
          message: error.message,
        },
      },
      {
        headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
        status: error.status,
      },
    );
  }

  if (error instanceof ZodError) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          details: validationDetails(error),
          message: "The request data is invalid.",
        },
      },
      { status: 422 },
    );
  }

  if (
    error instanceof Error &&
    [
      "MongoNetworkError",
      "MongoServerError",
      "MongoServerSelectionError",
      "MongooseError",
    ].includes(error.name)
  ) {
    return Response.json(
      {
        error: {
          code: "STORAGE_UNAVAILABLE",
          message: "Memory storage is temporarily unavailable.",
        },
      },
      { status: 503 },
    );
  }

  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "The request could not be completed.",
      },
    },
    { status: 500 },
  );
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>,
  maximumBytes = 128_000,
): Promise<T> {
  const contentType = (request.headers.get("content-type") ?? "")
    .split(";", 1)[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json" && !contentType.endsWith("+json")) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Content-Type must be application/json.",
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);

  if (Number.isFinite(declaredLength) && declaredLength > maximumBytes) {
    throw new ApiError(
      413,
      "PAYLOAD_TOO_LARGE",
      "The request body is too large.",
    );
  }

  const body = await request.text();

  if (new TextEncoder().encode(body).byteLength > maximumBytes) {
    throw new ApiError(
      413,
      "PAYLOAD_TOO_LARGE",
      "The request body is too large.",
    );
  }

  try {
    return schema.parse(JSON.parse(body) as unknown);
  } catch (error) {
    if (error instanceof ZodError) {
      throw error;
    }

    throw new ApiError(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
}
