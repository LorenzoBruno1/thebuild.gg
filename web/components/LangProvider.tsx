"use client";
import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LANG, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>(DEFAULT_LANG);

/** Gives client components the language the server rendered with. */
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Ctx value={lang}>{children}</Ctx>;
}

export const useLang = () => useContext(Ctx);
