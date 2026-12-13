import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/game/", "/player/"] }, sitemap: "https://thebuild.gg/sitemap.xml" };
}
