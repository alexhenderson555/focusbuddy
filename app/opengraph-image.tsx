import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontWeight: 700,
            color: "#242424",
            letterSpacing: -1,
          }}
        >
          Focus Buddy
        </div>
        <div style={{ fontSize: 32, color: "#898989", marginTop: 24 }}>
          Работай рядом с незнакомцем — молча, на видео
        </div>
      </div>
    ),
    { ...size },
  );
}
