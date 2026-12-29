import type { MetadataRoute } from "next";
import { COMMON } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

/**
 * Makes the site installable: on a phone or a tablet, "Add to Home Screen" (Safari) or "Install app" (Chrome, Edge)
 * puts thebuild on the home screen with its own icon, and it opens full screen, without the browser's bars.
 * The shortcuts are the long-press menu of the icon (Android, Windows).
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const lang = await getLang();
  const t = COMMON[lang].nav;
  return {
    id: "/",
    name: "thebuild.gg",
    short_name: "thebuild",
    description: COMMON[lang].slogan,
    lang,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0e1210",
    theme_color: "#0e1210",
    categories: ["games", "sports", "utilities"],
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: t.tierList, url: "/tier-list", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: t.champions, url: "/build", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: "Counters", url: "/counters", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
      { name: t.items, url: "/item", icons: [{ src: "/pwa/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
