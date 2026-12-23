import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #7a1f33 0%, #3d0d17 100%)",
          color: "#fbf3e4",
          fontSize: 64,
          fontWeight: 700,
        }}
      >
        LG
      </div>
    ),
    size,
  );
}
