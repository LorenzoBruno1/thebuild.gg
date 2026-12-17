/**
 * The League models shown in 3D, and the switch that shows them.
 * They come from modelviewer.lol, whose terms keep them inside their own embed: until modelviewer.lol agrees, the files
 * (public/models3d) stay out of the repository, listed in .git/info/exclude, and only a computer whose web/.env.local
 * has NEXT_PUBLIC_LOCAL_3D=1 shows them. Everywhere else, the live site included, the pages show their usual pictures.
 * Each model is frozen in one pose and packed small: 16-bit shapes, WebP paint, no normals since they are unlit.
 */
export const LOCAL_3D = process.env.NEXT_PUBLIC_LOCAL_3D === "1";

/** The jungle companions, by item id: Scorchclaw (damage), Gustwalker (speed), Mosstomper (shield). Grown-up form. */
export const PETS = [1101, 1102, 1103] as const;
export const PET_MODEL: Record<number, string> = { 1101: "/models3d/pets/1101.glb", 1102: "/models3d/pets/1102.glb", 1103: "/models3d/pets/1103.glb" };

/**
 * How the companions and the ward are seen: three-quarter, between profile and front, turned toward the left (toward the
 * page's text). They face the camera at about +15°, so +60° is 45° off; a ±12° sway never brings them back face-on.
 */
export const ITEM_VIEW = { orbit: { theta: 60, phi: 75, radius: "auto" }, sway: 12 };

/** Item pages with a model: the companions and the Stealth Ward (the yellow trinket). */
export const ITEM_MODEL: Record<number, string> = { ...PET_MODEL, 3340: "/models3d/wards/3340.glb" };

/** A dragon soul's drake, wings open. */
export const soulModel = (soul: string) => `/models3d/souls/${soul}.glb`;
