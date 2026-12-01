import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cidade Dorme",
    short_name: "Cidade Dorme",
    description: "Jogo de cidade dorme presencial, cada um no seu tablet.",
    start_url: "/",
    display: "fullscreen",
    display_override: ["fullscreen", "standalone"],
    orientation: "any",
    background_color: "#0b0a1a",
    theme_color: "#0b0a1a",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
