import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { ModeSoon } from "@/components/ModeTabs";
import { getLang } from "@/lib/lang";

/** The Arena tier list. No data yet: the page says it is coming, and stays out of search engines until then. */
export async function generateMetadata(): Promise<Metadata> {
  const fr = (await getLang()) === "fr";
  return { title: fr ? "Tier list Arena" : "Arena tier list", robots: { index: false, follow: true }, alternates: { canonical: "/tier-list/arena" } };
}

export default async function ArenaTierListPage() {
  const lang = await getLang();
  return (
    <>
      <Header />
      <ModeSoon mode="arena" lang={lang} />
    </>
  );
}
