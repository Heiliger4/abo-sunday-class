import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saris Abo Orthodox Tewahedo Church",
    short_name: "Saris Abo",
    description: "Learning, spiritual growth and the traditions of the Ethiopian Orthodox Tewahedo Church.",
    start_url: "/",
    display: "standalone",
    background_color: "#f9f6ee",
    theme_color: "#141a2e",
    lang: "en",
    categories: ["education", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
