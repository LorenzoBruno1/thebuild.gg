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
 * The camera sits at 80% of the distance that would fit the whole model, so they fill their frame.
 */
export const ITEM_VIEW = { orbit: { theta: 60, phi: 75, radius: "80%" }, sway: 12 };

/**
 * The Stealth Ward (yellow trinket), the yellow crystal between its leaves: turned 20° from the front, the pose Emma chose
 * (the big leaf curling down on the left, both curls open on the right), with a slight sway that keeps that pose.
 */
export const WARD_VIEW = { orbit: { theta: 20, phi: 78, radius: "100%" }, sway: 6 };

/** Farsight Alteration (blue trinket), the blue crystal in its green curl: from the side where the crystal shows, like the icon. */
export const BLUE_VIEW = { orbit: { theta: -60, phi: 78, radius: "100%" }, sway: 14 };

/** Item pages with a model: the companions and the two trinket wards, with how each is seen. */
export const ITEM_MODEL: Record<number, { src: string; view: typeof ITEM_VIEW }> = {
  ...Object.fromEntries(PETS.map((p) => [p, { src: PET_MODEL[p], view: ITEM_VIEW }])),
  3340: { src: "/models3d/wards/3340.glb", view: WARD_VIEW },
  3363: { src: "/models3d/wards/3363.glb", view: BLUE_VIEW },
};

/** The Christmas poro (Santa hat, reindeer antlers): its 9-second idle in a loop, looking about, then the tongue out. */
export const PORO = { src: "/models3d/poro.glb", animation: "Idle1", still: 4.5, target: "-0.096m 0.973m -0.052m", orbit: { theta: -30, phi: 72, radius: "5.2m" }, sway: 10 };
/** A baby poro, tongue out (its idle; "poro_baby_fidget.anm" turns it round and licks). Not placed yet. */
export const PORO_SMALL = { src: "/models3d/poro-small.glb", animation: "Idle_Basic", still: 1, orbit: { theta: -30, phi: 75, radius: "90%" }, sway: 10 };
/** The mascot duck brandishing its knife, its taunt in a loop, beside the Arena tier list's title. Built from Ahri's orb in
 * Spirit Blossom Springs (her duck), standing in place: the knife is rebuilt from its paint, which the model carries. */
export const DUCK_ARENA = { src: "/models3d/mascot/duck.glb", animation: "Taunt", still: 0.2, target: "-0.197m 0.077m 0.105m", orbit: { theta: 15, phi: 80, radius: "2.05m" }, sway: 8 };
/** Teemo's training dummy, standing beside the coach review of a game: what the player trains on. It has no animation of its
 * own and stays still, seen three-quarter; its paint is dark, hence the brighter light. */
export const TARGET_DUMMY = { src: "/models3d/target-dummy.glb", target: "0.038m 0.691m 0.029m", orbit: { theta: 22, phi: 80, radius: "3m" }, exposure: 1.5, sway: 0 };

/** A dragon soul's drake, wings open. */
export const soulModel = (soul: string) => `/models3d/souls/${soul}.glb`;
