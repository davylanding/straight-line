import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Straight Line",
  description: "An AI-powered daily planner for students: time blocks, to-dos and reminders.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f5f8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#e9ebf0] md:py-8">
        {/* Phone-width frame: full screen on phones, a centered "device" on laptops */}
        <div className="phone relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#f4f5f8] md:h-[min(860px,calc(100dvh-4rem))] md:rounded-[36px] md:shadow-2xl md:ring-1 md:ring-black/5">
          {children}
        </div>
      </body>
    </html>
  );
}
