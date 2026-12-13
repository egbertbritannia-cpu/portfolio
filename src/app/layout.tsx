import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { portfolioData } from "@/data/portfolio";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${portfolioData.profile.name} — ${portfolioData.profile.role}`,
  description: portfolioData.profile.subheadline,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-[#FAFAFA] text-[#111111] antialiased">
        {children}
      </body>
    </html>
  );
}
