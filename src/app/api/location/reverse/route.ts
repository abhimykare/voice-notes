import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/api/errors";
import {
  checkRateLimit,
  rateLimitHeaders,
} from "@/lib/api/rate-limit";

export const dynamic = "force-dynamic";

const coordinateSchema = z
  .string()
  .trim()
  .min(1)
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const locationQuerySchema = z.object({
  latitude: coordinateSchema.pipe(z.number().min(-90).max(90)),
  longitude: coordinateSchema.pipe(z.number().min(-180).max(180)),
});

const nominatimResponseSchema = z.object({
  display_name: z.string().min(1),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const location = locationQuerySchema.parse({
      latitude: url.searchParams.get("latitude"),
      longitude: url.searchParams.get("longitude"),
    });
    const rateLimit = checkRateLimit(request, {
      limit: 6,
      namespace: "reverse-location",
      windowMs: 60_000,
    });
    const providerURL = new URL("https://nominatim.openstreetmap.org/reverse");
    providerURL.searchParams.set("format", "jsonv2");
    providerURL.searchParams.set("lat", String(location.latitude));
    providerURL.searchParams.set("lon", String(location.longitude));
    providerURL.searchParams.set("zoom", "14");
    providerURL.searchParams.set("addressdetails", "0");

    let response: Response;
    try {
      response = await fetch(providerURL, {
        headers: {
          Accept: "application/json",
          Referer: "https://memoravoiceai.vercel.app",
          "User-Agent":
            "MemoraVoiceAI/1.0 (https://memoravoiceai.vercel.app)",
        },
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      throw new ApiError(
        502,
        "LOCATION_PROVIDER_UNAVAILABLE",
        "A place label could not be found right now.",
      );
    }

    if (!response.ok) {
      throw new ApiError(
        502,
        "LOCATION_PROVIDER_UNAVAILABLE",
        "A place label could not be found right now.",
      );
    }

    const result = nominatimResponseSchema.parse(await response.json());
    const label = result.display_name.slice(0, 160);

    return Response.json(
      { data: { label } },
      {
        headers: {
          "Cache-Control": "private, no-store",
          ...rateLimitHeaders(rateLimit),
        },
      },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
