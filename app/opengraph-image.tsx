import { ImageResponse } from "next/og";

export const alt = "SorutoNET — maimai DX Catalog";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const tags = ["Collections", "Music & Charts", "Maps & Items", "Player Card API"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #ffffff 0%, #f4f4f5 55%, #e9e9ec 100%)",
          color: "#09090b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <div
            style={{
              width: 128,
              height: 128,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 30,
              background: "#09090b",
              color: "#ffffff",
              fontSize: 84,
              fontWeight: 700,
              letterSpacing: -2,
            }}
          >
            S
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: -2, lineHeight: 1.05 }}>
              SorutoNET
            </div>
            <div style={{ fontSize: 30, color: "#52525b", letterSpacing: -0.5 }}>
              maimai DX Catalog
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 26px",
                borderRadius: 999,
                border: "2px solid #d4d4d8",
                background: "rgba(255, 255, 255, 0.75)",
                fontSize: 26,
                fontWeight: 500,
                color: "#27272a",
              }}
            >
              {tag}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #e4e4e7",
            paddingTop: 28,
            fontSize: 26,
            color: "#71717a",
          }}
        >
          <span>maimaidx.app</span>
          <span>maimai DX · Collections · Charts · Maps</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
