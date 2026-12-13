// Champion skins, shared by the server and the browser: no I/O.
import skinData from "@/data/skins.json";
import type { Lang } from "./i18n";

const CDN = "https://ddragon.leagueoflegends.com/cdn/img/champion";
const all = skinData as Record<string, { num: number; en: string; fr: string }[]>;

/**
 * The profile banner uses Riot's "centered" splash (1280×720, same art reframed so the champion sits in the middle),
 * for every champion and skin: in a wide, short strip the plain splash often left the champion out of the frame.
 */
// Riot's "centered" folder spells one champion differently from its id.
const CENTERED: Record<string, string> = { Fiddlesticks: "FiddleSticks" };
export const bannerSrc = (id: string, num = 0) => `${CDN}/centered/${CENTERED[id] ?? id}_${num}.jpg`;
/** The tall loading-screen art (308×560), for portrait cards. */
export const loadingSrc = (id: string, num = 0) => `${CDN}/loading/${id}_${num}.jpg`;
/** How the banner is framed and faded, shared by the profile and its preview on /account so both show the same crop. */
export const BANNER_FADE = "linear-gradient(90deg, transparent 0%, rgb(0 0 0 / 0.55) 22%, #000 46%)";
export const BANNER_IMG = { width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 24%", opacity: 0.6, filter: "none", transform: "scale(1.02)" } as const;
/** The splash of a skin: our local copy for the base skin, Data Dragon for the others. */
export const splashSrc = (id: string, num = 0) => (num === 0 ? `/dd/splash/${id}.webp` : `${CDN}/splash/${id}_${num}.jpg`);

/** A champion's skins (base skin excluded), named in the reader's language. */
export const skinsOf = (id: string, lang: Lang) => (all[id] ?? []).map((k) => ({ num: k.num, name: k[lang] }));

/** Skin 0 (the base) or one Riot lists for this champion. */
export const isSkin = (id: string, num: number) => num === 0 || (all[id] ?? []).some((k) => k.num === num);
