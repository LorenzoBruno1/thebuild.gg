// The brand in one place: no I/O, safe to import from client components.
export const SLOGAN = "The perfect build for every situation";
/** High-elo games behind the builds, rounded down. Checked against the data in plan.test.ts: raise it when the data grows. */
export const GAMES = 42_000;
export const PROOF = `Built from ${GAMES.toLocaleString("en-US")}+ high-elo games`;
/** Shown on the legal pages. The mailbox must exist before launch. */
export const CONTACT = "contact@thebuild.gg";
/** Date of the last change to the privacy policy or the terms. */
export const LEGAL_UPDATED = "29 November 2026";
