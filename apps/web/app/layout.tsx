import type { Metadata } from "next";
import "./globals.css";
import Header from "./components/Header";
import Footer from "./components/Footer";
import DisclaimerBanner from "./components/DisclaimerBanner";

export const metadata: Metadata = {
  title: "RainCast — Radar Nowcasting Workbench",
  description:
    "Research demo comparing ConvLSTM radar nowcast with observations and persistence baseline.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Header />
        <DisclaimerBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
