import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: "700",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "WorkRadar", template: "%s · WorkRadar" },
  description: "Plan the team's day and close it with what was done and missed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${hanken.variable} antialiased`}>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-field focus:bg-card focus:px-4 focus:py-3"
        >
          Skip to the main content
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-5 pb-12 md:px-14">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
