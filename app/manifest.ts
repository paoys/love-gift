import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Love Gift Studio",
    short_name: "Love Gift",
    description: "Make a little corner of the internet for someone you love.",
    start_url: "/studio",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f6f0e7",
    theme_color: "#7a1f33",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
