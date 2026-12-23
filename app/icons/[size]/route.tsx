import { ImageResponse } from "next/og";

export const dynamic = "force-static";

function monogram(size: number) {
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
          fontSize: size * 0.36,
          fontWeight: 700,
          letterSpacing: size * 0.01,
        }}
      >
        LG
      </div>
    ),
    { width: size, height: size },
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  if (size === "192") return monogram(192);
  if (size === "512") return monogram(512);
  return new Response("Not found", { status: 404 });
}
