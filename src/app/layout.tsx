import type { Metadata, Viewport } from "next";
import { Cinzel_Decorative, Nunito } from "next/font/google";
import "./globals.css";

const display = Cinzel_Decorative({ subsets: ["latin"], weight: ["700", "900"], variable: "--font-display-family" });
const body = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-body-family" });

export const metadata: Metadata = {
  title: "Cidade Dorme",
  description: "Jogo de cidade dorme para jogar presencialmente, cada um no seu tablet.",
  appleWebApp: { capable: true, title: "Cidade Dorme", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0b0a1a",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body className="antialiased min-h-full">{children}</body>
    </html>
  );
}
