import { ImageResponse } from "next/og";

/** Ícone do app: lua crescente dourada sobre o céu noturno */
export function moonIcon(size: number) {
  const moon = size * 0.52;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 70% 20%, #2b2470, #0b0a1a)" }}>
        <div style={{ position: "relative", width: moon, height: moon, display: "flex" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#f4d27a" }} />
          <div style={{ position: "absolute", width: moon, height: moon, borderRadius: "50%", background: "#1a1645", left: moon * 0.3, top: -moon * 0.12 }} />
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
