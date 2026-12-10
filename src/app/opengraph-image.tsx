import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The share image for every page that doesn't set its own (a CMS page's seo.og_image_url wins).
// Generated once at build time. Brand: warm off-white, the orange wordmark, Charcoal headline, and the
// verification claim on a Dark Orange band (white on Brand Orange fails contrast, so it is never the fill).
export const alt = "SupaChefs: homemade meals from verified home cooks in Cebu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(
    join(process.cwd(), "public/images/supachefs-wordmark.png"),
  );
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#FAF7F5",
        color: "#2A1F1A",
      }}
    >
      <img src={logoSrc} width={352} height={80} alt="" />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        <div
          style={{
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "-2px",
            maxWidth: 960,
          }}
        >
          Homemade meals from home cooks in Cebu.
        </div>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            background: "#C03A10",
            color: "#FFFFFF",
            fontSize: 32,
            fontWeight: 700,
            padding: "16px 28px",
            borderRadius: 14,
          }}
        >
          Every chef: ID check, a call and a kitchen visit
        </div>
      </div>
    </div>,
    size,
  );
}
