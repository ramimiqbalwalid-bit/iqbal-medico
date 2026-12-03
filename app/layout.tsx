
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Iqbal Medico | Attendance Management System",
  description:
    "Modern QR-based employee attendance management system for Iqbal Medico.",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col medical-theme">
        <div className="medical-background" aria-hidden="true">
          <span className="medical-symbol symbol-one">✚</span>
          <span className="medical-symbol symbol-two">＋</span>
          <span className="medical-symbol symbol-three">✚</span>
          <span className="medical-symbol symbol-four">＋</span>
        </div>

        <div className="relative z-10 flex min-h-screen flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
