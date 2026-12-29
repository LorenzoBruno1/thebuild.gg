import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { COMMON } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { Footer } from "@/components/Footer";
import { LangProvider } from "@/components/LangProvider";
import { TabBar } from "@/components/TabBar";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

const DESCRIPTION = {
  en: "Enter your Riot ID: thebuild.gg reads your live League of Legends game and builds for your matchup and both teams, item by item, from high-elo games.",
  fr: "Le build parfait pour chaque situation. Entre ton Riot ID : thebuild.gg lit ta partie de League of Legends en cours et construit ton build pour ce matchup et ces deux équipes, objet par objet, à partir de parties high-elo.",
};

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    // In development, leave it unset so the share image is served by the local site (Safari tiles, link previews).
    metadataBase: process.env.NODE_ENV === "production" ? new URL("https://thebuild.gg") : undefined,
    title: { default: `thebuild.gg · ${COMMON[lang].slogan}`, template: "%s · thebuild.gg" },
    description: DESCRIPTION[lang],
    openGraph: { siteName: "thebuild.gg", type: "website", images: ["/og.png"] },
    twitter: { card: "summary_large_image" },
    // Large previews for Discover; full snippets so AI answers can quote any passage.
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    // Added to the home screen of an iPhone or an iPad, the site opens full screen, under a see-through status bar
    // (the header makes room for it, globals.css). The manifest (app/manifest.ts) does the same for Android and Windows.
    appleWebApp: { capable: true, title: "thebuild", statusBarStyle: "black-translucent" },
    // Safari would turn scores and game counts into phone links.
    formatDetection: { telephone: false, date: false, address: false, email: false },
  };
}
// "cover": the page runs under the notch and the home bar too; the header, the tab bar and the page's sides keep clear
// of them with the safe-area insets (globals.css).
export const viewport: Viewport = { themeColor: "#0e1210", viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${inter.variable} ${jakarta.variable} antialiased`}>
      {/* In the layout, not in metadata: a page's own alternates (canonical) would replace it. */}
      <head><link rel="alternate" type="application/rss+xml" title="thebuild.gg" href="/feed.xml" /></head>
      <body className="min-h-dvh flex flex-col">
        <LangProvider lang={lang}>
        <div className="flex-1">{children}</div>
        <Footer lang={lang} />
        <TabBar />
        </LangProvider>
      </body>
    </html>
  );
}
