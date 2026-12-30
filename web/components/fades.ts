/**
 * Eased fades for pictures (smoothstep stops): a straight two-stop fade starts and ends with a visible line, this one does
 * not. The profile banner's art fades in from transparent on its left edge to full at half its width. It replaces
 * BANNER_FADE from lib/skins.ts (Emma, 2026-12-30: the fades looked "très coupé").
 */
export const BANNER_FADE_EASED = "linear-gradient(90deg, rgb(0 0 0 / 0.000) 0.0%, rgb(0 0 0 / 0.020) 4.2%, rgb(0 0 0 / 0.074) 8.3%, rgb(0 0 0 / 0.156) 12.5%, rgb(0 0 0 / 0.259) 16.7%, rgb(0 0 0 / 0.376) 20.8%, rgb(0 0 0 / 0.500) 25.0%, rgb(0 0 0 / 0.624) 29.2%, rgb(0 0 0 / 0.741) 33.3%, rgb(0 0 0 / 0.844) 37.5%, rgb(0 0 0 / 0.926) 41.7%, rgb(0 0 0 / 0.980) 45.8%, rgb(0 0 0 / 1.000) 50.0%)";
