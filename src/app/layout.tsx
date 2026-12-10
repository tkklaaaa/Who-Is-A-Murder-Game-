import type { Metadata } from "next";
import { Noto_Sans_Thai, Playfair_Display } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Who is a Murder? — AI Party Mystery Board Game",
  description: "เกมปาร์ตี้สืบสวนหาฆาตกร แต่งเรื่องและคำใบ้ด้วย AI ตามอาชีพและของที่ผู้เล่นพกมา",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`dark ${notoSansThai.variable} ${playfair.variable}`}>
      <body className="min-h-screen bg-[#09090d] font-sans text-zinc-100 antialiased selection:bg-rose-500/30 selection:text-rose-200">
        <ThemeProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
