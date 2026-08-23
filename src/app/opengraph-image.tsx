import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** ==> the shared social card is generated at build time so it always matches the brand */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "flex-start",
          background:
            "linear-gradient(135deg, #f7f5f1 0%, #edeafd 55%, #e2f4ee 100%)",
          color: "#20222b",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: "64px 72px",
          width: "100%",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: 20 }}>
          <div
            style={{
              alignItems: "center",
              background: "#6656cc",
              borderRadius: 24,
              display: "flex",
              height: 84,
              justifyContent: "center",
              width: 84,
            }}
          >
            <svg
              fill="none"
              height="46"
              stroke="#ffffff"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
              width="46"
            >
              <path d="M2 10v3" />
              <path d="M6 6v11" />
              <path d="M10 3v18" />
              <path d="M14 8v7" />
              <path d="M18 5v13" />
              <path d="M22 10v3" />
            </svg>
          </div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
            MemoraVoice{" "}
            <span style={{ color: "#6656cc", marginLeft: 12 }}>AI</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              fontSize: 84,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.02,
              maxWidth: 980,
            }}
          >
            Speak the moment. Keep the feeling.
          </div>
          <div
            style={{
              color: "#3f3d46",
              display: "flex",
              fontSize: 32,
              lineHeight: 1.35,
              maxWidth: 960,
            }}
          >
            A private AI voice diary that turns spoken moments into searchable,
            editable memories.
          </div>
        </div>

        <div
          style={{
            alignItems: "center",
            color: "#5342b8",
            display: "flex",
            fontSize: 26,
            fontWeight: 600,
            gap: 16,
          }}
        >
          memoravoiceai.vercel.app
        </div>
      </div>
    ),
    { ...size },
  );
}
