import type { Metadata } from "next";
import { fontVariables } from "@/config/fonts";
import "./globals.css";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { StorageNotice } from "@/components/ui/StorageNotice";
import { NotificationProvider } from "@/components/notifications/NotificationProvider";

export const metadata: Metadata = {
  title: "Be Talha • Digital Compass & Mirror",
  description:
    "Check your time, hold your ground, mend your flaws, and rise to the height of your name.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontVariables} dark`} suppressHydrationWarning>
      <head>
        {/* When Bengali was chosen, the page stays hidden until it is translated, so English doesn't flash first (F6) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('betalha-lang')==='bn'){var d=document.documentElement;d.classList.add('lang-bn','i18n-pending');d.lang='bn';setTimeout(function(){d.classList.remove('i18n-pending')},2500)}}catch(e){}",
          }}
        />
      </head>
      <body
        style={{ backgroundColor: "#02040a", color: "#f8fafc" }}
        className="bg-cosmic-950 text-slate-100 antialiased selection:bg-cyan-500/20 selection:text-cyan-300"
      >
        <LanguageProvider>
          <NotificationProvider>
            {children}
            <StorageNotice />
          </NotificationProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
