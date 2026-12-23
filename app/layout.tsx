import type { Metadata, Viewport } from "next";
import { Caveat, Cormorant, DM_Serif_Display, Inter, Nunito, Parisienne, Playfair_Display } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";
import PerfHud from "@/components/PerfHud";

const parisienne = Parisienne({ weight: "400", subsets: ["latin"], variable: "--font-parisienne", display: "swap" });
const playfair = Playfair_Display({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const cormorant = Cormorant({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-cormorant", display: "swap" });
const dmSerif = DM_Serif_Display({ weight: "400", subsets: ["latin"], variable: "--font-dm-serif", display: "swap" });
const caveat = Caveat({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-caveat", display: "swap" });
const nunito = Nunito({ weight: ["400", "600", "700", "800"], subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const inter = Inter({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-inter", display: "swap" });

const fontVars = [parisienne, playfair, cormorant, dmSerif, caveat, nunito, inter].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: { default: "Love Gift", template: "%s · Love Gift" },
  description: "Make a little corner of the internet for someone you love.",
  applicationName: "Love Gift",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Love Gift", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#7a1f33",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>
        {children}
        <PwaRegister />
        <PerfHud />
      </body>
    </html>
  );
}
