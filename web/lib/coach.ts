import type { Lang } from "./i18n";
import type { Match, MatchPlayer, Timeline } from "./riot";

// The game analysis: what a coach would look at first, from Riot's end-of-game numbers and the minute-by-minute
// timeline. Every rule is a plain threshold on a number shown on the page; nothing here guesses intent.
// Thresholds are the usual coaching yardsticks (CS per minute, deaths before 14 minutes, vision per minute by role…).

export type Badge = { id: string; label: string; help: string; tone: "gold" | "good" | "info" | "bad" };
export type Insight = { kind: "good" | "bad"; title: string; text: string; weight: number; /** The same point in a few words with its number, for the one-line verdict. */ gist: string };
export type Zone = "ownBase" | "enemyBase" | "top" | "mid" | "bot" | "river" | "ownJungle" | "enemyJungle";

const MAP = 14870;
const tr = (lang: Lang) => (en: string, fr: string) => (lang === "fr" ? fr : en);
export const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
const k1 = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",")}k` : String(Math.round(n)));
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${k1(Math.abs(n))}`;
const csOf = (p: MatchPlayer) => p.totalMinionsKilled + p.neutralMinionsKilled;

/** Where on the map, from the player's side: blue base is bottom-left, red base top-right. */
export function zoneOf(x: number, y: number, team: number): Zone {
  const u = x / MAP, v = y / MAP;
  const blueSide = u + v < 1;
  if (u < 0.22 && v < 0.22) return team === 100 ? "ownBase" : "enemyBase";
  if (u > 0.78 && v > 0.78) return team === 200 ? "ownBase" : "enemyBase";
  if (u < 0.12 || v > 0.88) return "top";
  if (v < 0.12 || u > 0.88) return "bot";
  if (Math.abs(u - v) < 0.07) return "mid";
  if (Math.abs(u + v - 1) < 0.07) return "river";
  return blueSide === (team === 100) ? "ownJungle" : "enemyJungle";
}
export const zoneName = (z: Zone, lang: Lang) => {
  const t = tr(lang);
  return {
    ownBase: t("your base", "ta base"), enemyBase: t("the enemy base", "la base ennemie"), top: t("top lane", "la top lane"), mid: t("mid lane", "la mid lane"),
    bot: t("bot lane", "la bot lane"), river: t("the river", "la rivière"), ownJungle: t("your jungle", "ta jungle"), enemyJungle: t("the enemy jungle", "la jungle ennemie"),
  }[z];
};

/**
 * Titles a game earns, from the end-of-game numbers only (no timeline needed, so the match list can show them).
 * Like the stats sites do it: each one is a plain threshold on a number Riot gives at the end of the game, mostly from
 * its "challenges" counters (absent on games cached before we kept them: those badges are then simply not given).
 * Rare ones (gold) first, then the good ones, then the bad ones.
 */
export function badges(me: MatchPlayer, all: MatchPlayer[], minutes: number, lang: Lang): Badge[] {
  const t = tr(lang), out: Badge[] = [];
  const c = me.challenges ?? {};
  const team = all.filter((p) => p.teamId === me.teamId), foes = all.filter((p) => p.teamId !== me.teamId);
  const top = (f: (p: MatchPlayer) => number, among = all) => among.every((p) => f(p) <= f(me));
  const teamKills = Math.max(1, team.reduce((n, p) => n + p.kills, 0));
  const kp = (me.kills + me.assists) / teamKills;
  const dmgShare = me.totalDamageDealtToChampions / Math.max(1, team.reduce((n, p) => n + p.totalDamageDealtToChampions, 0));
  const support = me.teamPosition === "UTILITY", jungle = me.teamPosition === "JUNGLE";
  const vpm = me.visionScore / Math.max(1, minutes), cspm = csOf(me) / Math.max(1, minutes);
  const pctOf = (x: number) => `${Math.round(x * 100)}${lang === "fr" ? " %" : "%"}`;
  const n1 = (x: number) => (lang === "fr" ? x.toFixed(1).replace(".", ",") : x.toFixed(1));
  const add = (id: string, tone: Badge["tone"], label: string, help: string) => out.push({ id, tone, label, help });

  // ---- Rare ----
  if ((me.largestMultiKill ?? 0) >= 5) add("penta", "gold", "Pentakill", t("Killed all five enemies in a row.", "A tué les cinq ennemis d'affilée."));
  else if ((me.largestMultiKill ?? 0) === 4) add("quadra", "gold", t("Quadra kill", "Quadruplé"), t("Four kills in a row.", "Quatre kills d'affilée."));
  if (c.perfectGame) add("perfect", "gold", t("Perfect game", "Partie parfaite"), t("Won without the team giving a single kill.", "Victoire sans que l'équipe ne donne un seul kill."));
  if (me.win && me.deaths <= 1 && me.kills + me.assists >= 10 && minutes > 15) add("unstoppable", "gold", t("Unstoppable", "Inarrêtable"), t(`${me.kills}/${me.deaths}/${me.assists}: almost never died.`, `${me.kills}/${me.deaths}/${me.assists} : presque jamais mort.`));
  if (me.win && dmgShare >= 0.32 && top((p) => p.totalDamageDealtToChampions, team)) add("carry", "gold", t("Carry", "Porteur"), t(`Dealt ${pctOf(dmgShare)} of the team's damage to champions, and won.`, `A infligé ${pctOf(dmgShare)} des dégâts de l'équipe aux champions, et gagné.`));
  if ((me.objectivesStolen ?? c.epicMonsterSteals ?? 0) > 0) add("thief", "gold", t("Thief", "Voleur"), t("Stole an epic monster (dragon, Baron, Herald, grubs) from the enemy team.", "A volé un monstre épique (dragon, Baron, Héraut, larves) à l'équipe adverse."));

  // ---- Good ----
  if ((me.largestMultiKill ?? 0) === 3) add("triple", "good", t("Triple kill", "Triplé"), t("Three kills in a row.", "Trois kills d'affilée."));
  if (me.firstBloodKill) add("firstblood", "good", t("First blood", "Premier sang"), t("Got the first kill of the game.", "A fait le premier kill de la partie."));
  const kda = (me.kills + me.assists) / Math.max(1, me.deaths);
  if (kda >= 5 && me.kills + me.assists >= 8) add("kda", "good", t("High KDA", "Haut KDA"), t(`KDA of ${n1(kda)}: (kills + assists) / deaths of 5 or more.`, `KDA de ${n1(kda)} : (kills + assists) / morts de 5 ou plus.`));
  if (me.deaths <= 2 && minutes >= 20) add("survivor", "good", t("Survivor", "Survivant"), t(`Died only ${me.deaths} time${me.deaths > 1 ? "s" : ""} in ${Math.round(minutes)} minutes.`, `N'est mort que ${me.deaths} fois en ${Math.round(minutes)} minutes.`));
  if (c.laningPhaseGoldExpAdvantage === 1 && !jungle) add("lane", "good", t("Lane won", "Lane gagnée"), t("Clearly ahead of the lane opponent in gold and experience at the end of the laning phase (14 min).", "Nettement devant son adversaire de lane en or et en expérience à la fin de la phase de lane (14 min)."));
  if ((c.soloKills ?? 0) >= 3) add("duelist", "good", t("Duelist", "Duelliste"), t(`${c.soloKills} kills alone, with no ally helping.`, `${c.soloKills} kills en solo, sans l'aide d'un allié.`));
  if ((c.outnumberedKills ?? 0) >= 2) add("outnumbered", "good", t("One against many", "Seul contre tous"), t(`${c.outnumberedKills} kills while outnumbered.`, `${c.outnumberedKills} kills en étant en infériorité numérique.`));
  if (top((p) => p.visionScore) && vpm >= (support ? 2 : 1.2)) add("omniscient", "good", "Omniscient", t(`Best vision score of the game (${me.visionScore}).`, `Meilleur score de vision de la partie (${me.visionScore}).`));
  else if (vpm >= (support ? 2 : jungle ? 1.1 : 0.9) && minutes >= 15) add("vision", "good", t("Good vision", "Bonne vision"), t(`Vision score of ${n1(vpm)} per minute.`, `Score de vision de ${n1(vpm)} par minute.`));
  if ((c.wardTakedowns ?? 0) >= 10) add("sweeper", "good", t("Ward hunter", "Chasseur de balises"), t(`Destroyed ${c.wardTakedowns} enemy wards.`, `A détruit ${c.wardTakedowns} balises ennemies.`));
  if ((c.kTurretsDestroyedBeforePlatesFall ?? 0) >= 1) add("fasttower", "good", t("Fast tower", "Tueur de tour rapide"), t("Destroyed a tower before its plates fell (14 min).", "A détruit une tour avant que les plaques ne disparaissent (14 min)."));
  if ((me.turretTakedowns ?? 0) >= 5) add("siege", "good", t("Tower crusher", "Destructeur de tours"), t(`Took part in ${me.turretTakedowns} tower kills.`, `A participé à la destruction de ${me.turretTakedowns} tours.`));
  // One Baron is in almost every long game: only two or more is worth a title.
  if ((c.baronTakedowns ?? 0) >= 2) add("baron", "good", t("Baron slayer", "Tueur de Nashor"), t(`Took part in ${c.baronTakedowns} Baron Nashor kills.`, `A participé à ${c.baronTakedowns} Baron Nashor.`));
  if ((c.dragonTakedowns ?? 0) >= 3) add("dragons", "good", t("Dragon hunter", "Chasseur de dragons"), t(`Took part in ${c.dragonTakedowns} dragon kills.`, `A participé à ${c.dragonTakedowns} dragons.`));
  if (top((p) => p.goldEarned) && !support) add("rich", "good", t("Banker", "Banquier"), t(`Most gold of the game (${k1(me.goldEarned)}).`, `Le plus d'or de la partie (${k1(me.goldEarned)}).`));
  if (!support && cspm >= 8) add("farmer", "good", t("Farm machine", "Machine à farm"), t(`${n1(cspm)} CS per minute.`, `${n1(cspm)} CS par minute.`));
  if (kp >= 0.75 && teamKills >= 15) add("everywhere", "good", t("Everywhere", "Partout à la fois"), t(`In ${pctOf(kp)} of the team's kills.`, `Présent sur ${pctOf(kp)} des kills de l'équipe.`));
  if ((c.saveAllyFromDeath ?? 0) >= 1) add("saviour", "good", t("Saviour", "Sauveur"), t("Saved an ally who was about to die (heal, shield or crowd control).", "A sauvé un allié qui allait mourir (soin, bouclier ou contrôle)."));
  if ((c.effectiveHealAndShielding ?? 0) >= 6000) add("healer", "good", t("Healer", "Soigneur"), t(`${k1(c.effectiveHealAndShielding ?? 0)} heals and shields on allies.`, `${k1(c.effectiveHealAndShielding ?? 0)} de soins et boucliers sur les alliés.`));
  if (top((p) => p.challenges?.enemyChampionImmobilizations ?? 0) && (c.enemyChampionImmobilizations ?? 0) >= 25) add("cc", "good", t("Crowd controller", "Contrôleur"), t(`Most enemies immobilized in the game (${c.enemyChampionImmobilizations}).`, `Le plus d'ennemis immobilisés de la partie (${c.enemyChampionImmobilizations}).`));
  if (top((p) => p.totalDamageTaken ?? 0) && me.deaths <= 4 && (me.totalDamageTaken ?? 0) > 0 && minutes > 15) add("wall", "good", t("The wall", "Le mur"), t(`Took the most damage (${k1(me.totalDamageTaken ?? 0)}) and died only ${me.deaths} times.`, `A encaissé le plus de dégâts (${k1(me.totalDamageTaken ?? 0)}) pour seulement ${me.deaths} morts.`));

  // ---- Bad ----
  if (me.deaths >= 10) add("rough", "bad", t("Rough game", "Partie difficile"), t(`Died ${me.deaths} times.`, `Est mort ${me.deaths} fois.`));
  if (kp < 0.3 && teamKills >= 10 && minutes >= 15) add("absent", "bad", t("Not involved", "Non concerné"), t(`In only ${pctOf(kp)} of the team's kills.`, `Présent sur seulement ${pctOf(kp)} des kills de l'équipe.`));
  if (!support && minutes > 20 && vpm < 0.4) add("dark", "bad", t("In the dark", "Dans le noir"), t(`Vision score of ${me.visionScore} in ${Math.round(minutes)} min.`, `Score de vision de ${me.visionScore} en ${Math.round(minutes)} min.`));
  if (!support && !jungle && minutes >= 20 && cspm < 5) add("farm", "bad", t("Low farm", "Farm faible"), t(`${n1(cspm)} CS per minute (5 or more is expected).`, `${n1(cspm)} CS par minute (on attend 5 ou plus).`));
  if (!support && minutes >= 15 && c.teamDamagePercentage !== undefined && c.teamDamagePercentage < 0.12) add("lowdmg", "bad", t("Low damage", "Peu de dégâts"), t(`Only ${pctOf(c.teamDamagePercentage)} of the team's damage to champions.`, `Seulement ${pctOf(c.teamDamagePercentage)} des dégâts de l'équipe aux champions.`));
  const lostBarons = Math.max(0, ...foes.map((p) => p.challenges?.teamBaronKills ?? 0));
  if (lostBarons >= 1 && !(c.teamBaronKills ?? 0)) add("lostbaron", "bad", t("Bad barons", "Mauvais barons"), t(`The enemy team took ${lostBarons} Baron${lostBarons > 1 ? "s" : ""}, yours none.`, `L'équipe adverse a pris ${lostBarons} Baron${lostBarons > 1 ? "s" : ""}, la tienne aucun.`));
  // Rarest first: the list shows only the first few.
  return out.sort((a, b) => (RARITY[a.id] ?? 50) - (RARITY[b.id] ?? 50));
}

/** Lower = rarer = shown first. Bad titles sit between: worth seeing, never drowned by common good ones. */
const RARITY: Record<string, number> = {
  penta: 1, perfect: 2, quadra: 3, thief: 4, unstoppable: 5, carry: 6,
  outnumbered: 10, duelist: 11, fasttower: 12, triple: 13, saviour: 14, cc: 15, baron: 16, dragons: 17,
  rough: 20, absent: 21, lostbaron: 22, lowdmg: 23, farm: 24, dark: 25,
  lane: 30, everywhere: 31, wall: 32, siege: 33, healer: 34, sweeper: 35, farmer: 36, rich: 37, firstblood: 38,
  kda: 40, survivor: 41, omniscient: 42, vision: 43,
};
/** At most this many titles per game in the match list. */
export const MAX_BADGES = 5;

/**
 * Profile titles: a game badge that comes back again and again becomes part of who the player is.
 * Level 1, 2, 3 from the share of games that earned it (at least `min` games, so two lucky games are not a title).
 */
export type Title = { id: string; label: string; help: string; level: 1 | 2 | 3; count: number; games: number };
const TITLES: Record<string, { en: string; fr: string; enHelp: string; frHelp: string; levels: [number, number, number]; min: number }> = {
  survivor: { en: "Immortal", fr: "Immortel", enHelp: "dies 2 times or less", frHelp: "meurt 2 fois ou moins", levels: [0.3, 0.5, 0.7], min: 4 },
  unstoppable: { en: "Unstoppable", fr: "Inarrêtable", enHelp: "wins almost without dying", frHelp: "gagne presque sans mourir", levels: [0.15, 0.25, 0.4], min: 3 },
  kda: { en: "KDA machine", fr: "Machine à KDA", enHelp: "KDA of 5 or more", frHelp: "KDA de 5 ou plus", levels: [0.3, 0.5, 0.7], min: 4 },
  carry: { en: "Carry", fr: "Porteur", enHelp: "deals a third of the team's damage and wins", frHelp: "fait un tiers des dégâts de l'équipe et gagne", levels: [0.15, 0.25, 0.4], min: 3 },
  baron: { en: "Nashor hunter", fr: "Chasseur de Nashor", enHelp: "takes 2 Barons or more", frHelp: "prend 2 Barons ou plus", levels: [0.15, 0.25, 0.4], min: 3 },
  dragons: { en: "Dragon tamer", fr: "Dompteur de dragons", enHelp: "takes 3 dragons or more", frHelp: "prend 3 dragons ou plus", levels: [0.2, 0.35, 0.5], min: 3 },
  omniscient: { en: "Eagle eye", fr: "Œil de lynx", enHelp: "great vision score", frHelp: "excellent score de vision", levels: [0.3, 0.5, 0.7], min: 4 },
  sweeper: { en: "Ward sweeper", fr: "Nettoyeur de balises", enHelp: "destroys 10 wards or more", frHelp: "détruit 10 balises ou plus", levels: [0.2, 0.35, 0.5], min: 3 },
  siege: { en: "Demolisher", fr: "Démolisseur", enHelp: "takes part in 5 towers or more", frHelp: "participe à 5 tours ou plus", levels: [0.2, 0.35, 0.5], min: 3 },
  fasttower: { en: "Tower rusher", fr: "Rusheur de tours", enHelp: "takes a tower before 14 min", frHelp: "prend une tour avant 14 min", levels: [0.15, 0.25, 0.4], min: 3 },
  duelist: { en: "Duelist", fr: "Duelliste", enHelp: "3 solo kills or more", frHelp: "3 kills en solo ou plus", levels: [0.15, 0.25, 0.4], min: 3 },
  lane: { en: "Lane king", fr: "Roi de la lane", enHelp: "wins the laning phase", frHelp: "gagne la phase de lane", levels: [0.3, 0.45, 0.6], min: 4 },
  saviour: { en: "Guardian angel", fr: "Ange gardien", enHelp: "saves an ally about to die", frHelp: "sauve un allié sur le point de mourir", levels: [0.2, 0.35, 0.5], min: 3 },
  healer: { en: "Medic", fr: "Infirmier", enHelp: "6k heals and shields or more", frHelp: "6k de soins et boucliers ou plus", levels: [0.2, 0.35, 0.5], min: 3 },
  cc: { en: "Jailer", fr: "Geôlier", enHelp: "most enemies immobilized", frHelp: "le plus d'ennemis immobilisés", levels: [0.2, 0.35, 0.5], min: 3 },
  farmer: { en: "Farmer", fr: "Fermier", enHelp: "8 CS per minute or more", frHelp: "8 CS par minute ou plus", levels: [0.25, 0.4, 0.6], min: 3 },
  everywhere: { en: "Everywhere", fr: "Ubiquiste", enHelp: "in 75% of the team's kills", frHelp: "sur 75 % des kills de l'équipe", levels: [0.15, 0.25, 0.4], min: 3 },
  outnumbered: { en: "Lone wolf", fr: "Loup solitaire", enHelp: "kills while outnumbered", frHelp: "tue en infériorité numérique", levels: [0.15, 0.25, 0.4], min: 3 },
  thief: { en: "Thief", fr: "Voleur", enHelp: "steals epic monsters", frHelp: "vole des monstres épiques", levels: [0.1, 0.2, 0.3], min: 2 },
};
export function titles(perGame: Badge[][], lang: Lang): Title[] {
  const games = perGame.length, count = new Map<string, number>();
  for (const g of perGame) for (const b of new Set(g.map((x) => x.id === "omniscient" || x.id === "vision" ? "omniscient" : x.id))) count.set(b, (count.get(b) ?? 0) + 1);
  const out: Title[] = [];
  for (const [id, n] of count) {
    const d = TITLES[id];
    if (!d || n < d.min) continue;
    const share = n / games, level = share >= d.levels[2] ? 3 : share >= d.levels[1] ? 2 : share >= d.levels[0] ? 1 : 0;
    if (!level) continue;
    out.push({ id, level, count: n, games, label: lang === "fr" ? d.fr : d.en,
      help: lang === "fr" ? `${n} parties sur ${games} : ${d.frHelp}.` : `${n} games out of ${games}: ${d.enHelp}.` });
  }
  return out.sort((a, b) => b.level - a.level || b.count / b.games - a.count / a.games).slice(0, 6);
}

export type Analysis = {
  minutes: number; me: MatchPlayer; foe?: MatchPlayer; myId: number; team: number;
  /** Per minute: my team's gold minus the enemy team's. */
  teamDiff: number[];
  /** Per minute, me minus my lane opponent. */
  duel: { gold: number[]; cs: number[]; xp: number[] } | null;
  phases: { label: string; gold: [number, number]; cs: [number, number]; k: number; d: number; a: number }[];
  /** `foes`: enemies who took part in the kill. `near`: allies within reach at that moment, null when positions are unknown. `far`: distance to the closest ally. */
  deaths: { t: number; x: number; y: number; zone: Zone; alone: boolean; lead: number; foes: number; near: number | null; far: number | null }[];
  kills: { t: number; x: number; y: number; zone: Zone }[];
  assists: { t: number; x: number; y: number }[];
  events: { t: number; kind: string; mine: boolean; label: string }[];
  vision: { placed: number; killed: number; control: number; score: number; perMin: number; rank: number };
  shares: { dmg: number; gold: number; kp: number };
  cs10: number | null;
  worst: { from: number; to: number; swing: number; deaths: number } | null;
  verdict: string; good: Insight[]; bad: Insight[]; badges: Badge[];
};

export function analyze(m: Match, tl: Timeline, puuid: string, lang: Lang): Analysis | null {
  const t = tr(lang);
  const ps = m.info.participants;
  const idx = ps.findIndex((p) => p.puuid === puuid);
  if (idx < 0) return null;
  const me = ps[idx], myId = me.participantId ?? idx + 1, team = me.teamId;
  const idOf = (p: MatchPlayer) => p.participantId ?? ps.indexOf(p) + 1;
  const mine = (id: number) => ps.find((p) => idOf(p) === id)?.teamId === team;
  const foe = me.teamPosition ? ps.find((p) => p.teamId !== team && p.teamPosition === me.teamPosition) : undefined;
  const foeId = foe && idOf(foe);
  const minutes = m.info.gameDuration / 60;
  const mates = ps.filter((p) => p.teamId === team);
  const support = me.teamPosition === "UTILITY", jungle = me.teamPosition === "JUNGLE";

  const sumTeam = (arr: number[], own: boolean) => ps.reduce((n, p) => n + ((p.teamId === team) === own ? arr[idOf(p) - 1] ?? 0 : 0), 0);
  const teamDiff = tl.frames.map((f) => sumTeam(f.gold, true) - sumTeam(f.gold, false));
  const duel = foeId ? {
    gold: tl.frames.map((f) => f.gold[myId - 1] - f.gold[foeId - 1]),
    cs: tl.frames.map((f) => f.cs[myId - 1] - f.cs[foeId - 1]),
    xp: tl.frames.map((f) => f.xp[myId - 1] - f.xp[foeId - 1]),
  } : null;
  const at = (arr: number[], minute: number) => arr[Math.min(arr.length - 1, minute)] ?? 0;
  const leadAt = (ms: number) => at(teamDiff, Math.floor(ms / 60000));

  // Where a player stood at a given moment. Riot gives positions once a minute only, so this is a straight line between the two
  // nearest readings, or the spot where they died if they died in between: right to within a short walk, not exact.
  const posAt = (id: number, ms: number): [number, number] | null => {
    const i = Math.max(0, Math.min(tl.frames.length - 1, Math.floor(ms / 60000))), f = tl.frames[i], g = tl.frames[i + 1];
    const a = f?.pos?.[id - 1], b = g?.pos?.[id - 1];
    if (!a || (a[0] === 0 && a[1] === 0)) return null;
    const died = tl.kills.find((k) => k.victim === id && k.t >= f.t && k.t < f.t + 60000);
    if (died) return died.t - ms < 20_000 ? [died.x, died.y] : a;
    if (!b) return a;
    const k = Math.min(1, Math.max(0, (ms - f.t) / 60000));
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const dist = (p: [number, number] | null, x: number, y: number) => (p ? Math.hypot(p[0] - x, p[1] - y) : null);
  const REACH = 3000; // about one screen: close enough to help within a few seconds
  const mateIds = mates.map(idOf).filter((id) => id !== myId);
  const alliesAround = (x: number, y: number, ms: number) => mateIds.map((id) => dist(posAt(id, ms), x, y)).filter((d): d is number => d != null);

  const deaths = tl.kills.filter((k) => k.victim === myId).map((k) => ({ t: k.t, x: k.x, y: k.y, zone: zoneOf(k.x, k.y, team), alone: !tl.kills.some((o) => o !== k && Math.abs(o.t - k.t) < 12_000 && mine(o.victim) === true && o.victim !== myId) && !tl.kills.some((o) => Math.abs(o.t - k.t) < 12_000 && mine(o.killer)), lead: leadAt(k.t), foes: (k.killer > 0 ? 1 : 0) + k.assists.length, around: alliesAround(k.x, k.y, k.t) }))
    .map(({ around, ...d }) => ({ ...d, near: around.length ? around.filter((x) => x <= REACH).length : null, far: around.length ? Math.min(...around) : null }));
  const kills = tl.kills.filter((k) => k.killer === myId).map((k) => ({ t: k.t, x: k.x, y: k.y, zone: zoneOf(k.x, k.y, team) }));
  const assists = tl.kills.filter((k) => k.assists.includes(myId)).map((k) => ({ t: k.t, x: k.x, y: k.y }));

  const monster = (kind: string, sub?: string) => ({
    DRAGON: sub === "ELDER_DRAGON" ? t("Elder dragon", "Dragon ancestral") : "Dragon", BARON_NASHOR: "Baron", RIFTHERALD: t("Herald", "Héraut"), HORDE: t("Void grubs", "Larves du Néant"), ATAKHAN: "Atakhan",
  } as Record<string, string>)[kind] ?? kind;
  const events = [
    ...tl.monsters.map((e) => ({ t: e.t, kind: e.kind, mine: e.team === team, label: monster(e.kind, e.sub) })),
    ...tl.buildings.filter((b) => b.kind !== "TOWER_BUILDING" || true).map((b) => ({ t: b.t, kind: b.kind === "INHIBITOR_BUILDING" ? "INHIB" : "TOWER", mine: b.lostBy !== team, label: b.kind === "INHIBITOR_BUILDING" ? t("Inhibitor", "Inhibiteur") : t("Tower", "Tour") })),
  ].sort((a, b) => a.t - b.t);

  const last = tl.frames.length - 1;
  const cut = [0, 10, 20, last].filter((c, i, a) => c <= last && (i === 0 || c > a[i - 1]));
  if (cut[cut.length - 1] !== last) cut.push(last);
  const phases = cut.slice(0, -1).map((from, i) => {
    const to = cut[i + 1], f0 = tl.frames[from], f1 = tl.frames[to];
    const inPhase = (ms: number) => ms >= from * 60000 && ms < (to === last ? Infinity : to * 60000);
    return {
      label: to === last && from >= 20 ? t(`${from} min to the end`, `${from} min à la fin`) : `${from}–${to} min`,
      gold: [f1.gold[myId - 1] - f0.gold[myId - 1], foeId ? f1.gold[foeId - 1] - f0.gold[foeId - 1] : 0] as [number, number],
      cs: [f1.cs[myId - 1] - f0.cs[myId - 1], foeId ? f1.cs[foeId - 1] - f0.cs[foeId - 1] : 0] as [number, number],
      k: kills.filter((x) => inPhase(x.t)).length, d: deaths.filter((x) => inPhase(x.t)).length, a: assists.filter((x) => inPhase(x.t)).length,
    };
  });

  const byVision = [...ps].sort((a, b) => b.visionScore - a.visionScore);
  const vision = {
    placed: me.wardsPlaced ?? tl.wards.filter((w) => w.placed && w.by === myId).length, killed: me.wardsKilled ?? tl.wards.filter((w) => !w.placed && w.by === myId).length,
    control: me.visionWardsBoughtInGame ?? tl.wards.filter((w) => w.placed && w.by === myId && w.kind === "CONTROL_WARD").length,
    score: me.visionScore, perMin: me.visionScore / Math.max(1, minutes), rank: byVision.indexOf(me) + 1,
  };
  const teamKills = Math.max(1, mates.reduce((n, p) => n + p.kills, 0));
  const shares = {
    dmg: me.totalDamageDealtToChampions / Math.max(1, mates.reduce((n, p) => n + p.totalDamageDealtToChampions, 0)),
    gold: me.goldEarned / Math.max(1, mates.reduce((n, p) => n + p.goldEarned, 0)), kp: (me.kills + me.assists) / teamKills,
  };
  const cs10 = last >= 10 ? tl.frames[10].cs[myId - 1] : null;

  // The five minutes where the player lost the most gold on their lane opponent.
  let worst: Analysis["worst"] = null;
  if (duel && last >= 8) {
    for (let i = 0; i + 5 <= last; i++) {
      const swing = duel.gold[i + 5] - duel.gold[i];
      if (!worst || swing < worst.swing) worst = { from: i, to: i + 5, swing, deaths: deaths.filter((d) => d.t >= i * 60000 && d.t < (i + 5) * 60000).length };
    }
    if (worst && worst.swing > -600) worst = null;
  }

  const good: Insight[] = [], bad: Insight[] = [];
  const G = (weight: number, title: string, text: string, gist: string) => good.push({ kind: "good", title, text, weight, gist });
  const B = (weight: number, title: string, text: string, gist: string) => bad.push({ kind: "bad", title, text, weight, gist });
  const pc = (x: number) => `${Math.round(x * 100)}${lang === "fr" ? " %" : "%"}`;
  const dec = (x: number) => x.toFixed(1).replace(".", lang === "fr" ? "," : ".");
  const foeName = "{foe}"; // replaced by the page with the champion's name

  // Lane.
  if (duel && !support && last >= 10) {
    const d15 = at(duel.gold, 15), c15 = at(duel.cs, 15), when = Math.min(15, last);
    if (d15 >= 800) G(8, t("Lane won", "Lane gagnée"), t(`At ${when} min you were ${signed(d15)} gold and ${signed(c15)} CS ahead of ${foeName}. That lead is what lets you move first to objectives.`, `À ${when} min tu avais ${signed(d15)} or et ${signed(c15)} CS d'avance sur ${foeName}. C'est cette avance qui te permet de bouger en premier sur les objectifs.`), t(`your lane, won by ${signed(d15)} gold at ${when} min`, `ta lane, gagnée avec ${signed(d15)} or à ${when} min`));
    else if (d15 <= -800) B(8, t("Lane lost", "Lane perdue"), t(`At ${when} min you were ${signed(d15)} gold and ${signed(c15)} CS behind ${foeName}. When behind, let the wave come to your tower, give up the CS that would cost you health, and trade only when your jungler is near.`, `À ${when} min tu avais ${signed(d15)} or et ${signed(c15)} CS de retard sur ${foeName}. En retard, laisse la vague venir sous ta tour, abandonne les CS qui te coûtent des PV, et n'échange que si ton jungler est à côté.`), t(`your lane, lost by ${signed(d15)} gold at ${when} min`, `ta lane, perdue avec ${signed(d15)} or à ${when} min`));
  }
  // Farm.
  if (!support && minutes > 12) {
    const cspm = csOf(me) / minutes, hi = jungle ? 5.8 : 7, lo = jungle ? 4.5 : 5.5;
    const ten = cs10 != null && !jungle ? t(` You had ${cs10} CS at 10 minutes (a good target is 70 to 80).`, ` Tu avais ${cs10} CS à 10 minutes (un bon objectif : 70 à 80).`) : "";
    if (cspm >= hi) G(6, t("Strong farm", "Bon farm"), t(`${dec(cspm)} CS per minute.${ten} Steady gold that does not depend on kills.`, `${dec(cspm)} CS par minute.${ten} De l'or régulier qui ne dépend pas des kills.`), t(`your farm (${dec(cspm)} CS per minute)`, `ton farm (${dec(cspm)} CS par minute)`));
    else if (cspm < lo) B(7, t("Farm too low", "Farm trop faible"), t(`${dec(cspm)} CS per minute.${ten} Fifteen CS are worth about one kill: between fights, go back to a side wave or your camps instead of waiting in mid.`, `${dec(cspm)} CS par minute.${ten} Quinze CS valent à peu près un kill : entre deux combats, retourne sur une vague de côté ou tes camps plutôt que d'attendre au mid.`), t(`your farm (${dec(cspm)} CS per minute)`, `ton farm (${dec(cspm)} CS par minute)`));
  }
  // Deaths.
  // One death in words: when, where, against how many, and whether anyone could help.
  const tell = (d: (typeof deaths)[number]) => {
    const help = d.far != null && d.far > 6000 ? t(", your team on the other side of the map", ", ton équipe à l'autre bout de la carte")
      : d.near === 0 ? t(", no ally in reach", ", aucun allié à portée") : d.near ? t(`, ${d.near} ${d.near > 1 ? "allies" : "ally"} in reach`, `, ${d.near} allié${d.near > 1 ? "s" : ""} à portée`) : "";
    return t(`${clock(d.t)} in ${zoneName(d.zone, lang)}${d.foes >= 2 ? `, against ${d.foes}` : ""}${help}`, `${clock(d.t)} dans ${zoneName(d.zone, lang)}${d.foes >= 2 ? `, face à ${d.foes}` : ""}${help}`);
  };
  const tellAll = (list: typeof deaths) => list.map(tell).join(lang === "fr" ? " ; " : "; ");
  // The death that was the easiest to see coming: the most outnumbered, the deepest.
  const worstOf = (list: typeof deaths) => [...list].sort((x, y) => (y.foes - (y.near ?? 1) + (y.zone === "enemyJungle" || y.zone === "enemyBase" ? 1 : 0)) - (x.foes - (x.near ?? 1) + (x.zone === "enemyJungle" || x.zone === "enemyBase" ? 1 : 0)))[0];
  const early = deaths.filter((d) => d.t < 14 * 60000), deep = deaths.filter((d) => d.zone === "enemyJungle" || d.zone === "enemyBase");
  const ahead = deaths.filter((d) => d.lead >= 2000), alone = deaths.filter((d) => d.alone);
  if (me.deaths <= 2 && minutes > 15) G(7, t("Very few deaths", "Très peu de morts"), t(`${me.deaths} death${me.deaths === 1 ? "" : "s"} in ${Math.round(minutes)} minutes: you never gave the enemy a free power spike.`, `${me.deaths} mort${me.deaths > 1 ? "s" : ""} en ${Math.round(minutes)} minutes : tu n'as jamais offert d'avance gratuite à l'adversaire.`), t(`staying alive (only ${me.deaths} death${me.deaths === 1 ? "" : "s"})`, `ta survie (${me.deaths} mort${me.deaths > 1 ? "s" : ""} seulement)`));
  if (early.length >= 3) B(9, t("Too many early deaths", "Trop de morts en début de partie"), t(`${early.length} deaths before 14 minutes (${tellAll(early)}). Each one costs about 300 gold plus the waves you miss. Before trading, check where the enemy jungler was last seen.`, `${early.length} morts avant 14 minutes (${tellAll(early)}). Chacune coûte environ 300 or plus les vagues manquées. Avant d'échanger, regarde où le jungler adverse a été vu pour la dernière fois.`), t(`your ${early.length} deaths before 14 minutes (${t("e.g. ", "dont ")}${tell(worstOf(early))})`, `tes ${early.length} morts avant 14 minutes (${t("e.g. ", "dont ")}${tell(worstOf(early))})`));
  if (deep.length >= 2) B(7, t("Deaths too far forward", "Morts trop avancé"), t(`${deep.length} deaths in enemy territory (${tellAll(deep)}). Go in there only with vision and allies in range.`, `${deep.length} morts en territoire ennemi (${tellAll(deep)}). N'y entre qu'avec de la vision et des alliés à portée.`), t(`your ${deep.length} deaths in enemy territory (${t("e.g. ", "dont ")}${tell(worstOf(deep))})`, `tes ${deep.length} morts en territoire ennemi (${t("e.g. ", "dont ")}${tell(worstOf(deep))})`));
  if (ahead.length >= 2) B(6, t("Deaths while ahead", "Morts alors que l'équipe menait"), t(`${ahead.length} deaths while your team led by 2k gold or more (${tellAll(ahead)}). With a lead, you carry a bounty: play with your team and take objectives.`, `${ahead.length} morts alors que ton équipe menait de 2k or ou plus (${tellAll(ahead)}). En avance, tu portes une prime : joue groupé et prends des objectifs.`), t(`your ${ahead.length} deaths while your team had the lead (${t("e.g. ", "dont ")}${tell(worstOf(ahead))})`, `tes ${ahead.length} morts alors que ton équipe avait l'avantage (${t("e.g. ", "dont ")}${tell(worstOf(ahead))})`));
  // Placement: deaths taken alone against several enemies, with no ally close enough to help.
  const caught = deaths.filter((d) => d.foes >= 2 && d.near === 0 && d.alone);
  if (caught.length >= 2 || (caught.length === 1 && me.deaths <= 3)) B(8, t("Bad positioning", "Mauvais placement"),
    t(`${caught.length} of your ${me.deaths} death${me.deaths > 1 ? "s" : ""} came alone against several enemies, with no ally close enough to help: ${caught.map(tell).join("; ")}. When several enemies are missing from the map, assume they are coming for you and back off before they show, not after.`,
      `${caught.length} de tes ${me.deaths} mort${me.deaths > 1 ? "s" : ""} : tu étais seul face à plusieurs adversaires, sans allié assez près pour t'aider (${caught.map(tell).join(" ; ")}). Quand plusieurs adversaires ont disparu de la carte, pars du principe qu'ils viennent sur toi et recule avant de les voir, pas après.`),
    t(`your positioning: ${caught.length} death${caught.length > 1 ? "s" : ""} alone against several enemies`, `ton placement : ${caught.length} mort${caught.length > 1 ? "s" : ""} seul face à plusieurs adversaires`));
  else if (alone.length >= 3 && alone.length >= me.deaths / 2) B(5, t("Caught alone", "Pris seul"), t(`${alone.length} of your ${me.deaths} deaths happened with no teammate fighting nearby (${tellAll(alone)}). Look at the minimap before stepping past your vision.`, `${alone.length} de tes ${me.deaths} morts ont eu lieu sans allié qui se battait à côté (${tellAll(alone)}). Regarde la minicarte avant de dépasser ta vision.`), t(`your ${alone.length} deaths with no teammate nearby (${t("e.g. ", "dont ")}${tell(worstOf(alone))})`, `tes ${alone.length} morts sans allié à côté (${t("e.g. ", "dont ")}${tell(worstOf(alone))})`));
  const deadShare = (me.totalTimeSpentDead ?? 0) / Math.max(1, m.info.gameDuration);
  if (deadShare > 0.14) B(5, t("A lot of time dead", "Beaucoup de temps mort"), t(`You spent ${pc(deadShare)} of the game on a grey screen (${clock((me.totalTimeSpentDead ?? 0) * 1000)}).`, `Tu as passé ${pc(deadShare)} de la partie en écran gris (${clock((me.totalTimeSpentDead ?? 0) * 1000)}).`), t(`your time spent dead (${pc(deadShare)} of the game)`, `ton temps passé mort (${pc(deadShare)} de la partie)`));
  // Vision.
  const vHi = support ? 2 : 1.1, vLo = support ? 1.3 : 0.6;
  if (vision.perMin >= vHi) G(support ? 7 : 4, t("Good vision", "Bonne vision"), t(`Vision score ${vision.score} (${dec(vision.perMin)} per minute, ${vision.rank}${vision.rank === 1 ? "st" : vision.rank === 2 ? "nd" : vision.rank === 3 ? "rd" : "th"} of the game): ${vision.placed} wards placed, ${vision.killed} removed.`, `Score de vision de ${vision.score} (${dec(vision.perMin)} par minute, ${vision.rank}${vision.rank === 1 ? "er" : "e"} de la partie) : ${vision.placed} balises posées, ${vision.killed} détruites.`), t(`your vision (${vision.placed} wards placed, score ranked ${vision.rank} of 10)`, `ta vision (${vision.placed} balises posées, ${vision.rank}${vision.rank === 1 ? "er" : "e"} score de la partie)`));
  else if (vision.perMin < vLo && minutes > 15) B(support ? 8 : 5, t("Not enough vision", "Vision insuffisante"), t(`Vision score ${vision.score} (${dec(vision.perMin)} per minute): ${vision.placed} wards placed, ${vision.killed} removed. Use your trinket as soon as it is up, and ward before an objective, not during.`, `Score de vision de ${vision.score} (${dec(vision.perMin)} par minute) : ${vision.placed} balises posées, ${vision.killed} détruites. Utilise ta relique dès qu'elle est disponible, et pose la vision avant un objectif, pas pendant.`), t(`your vision (only ${vision.placed} wards placed)`, `ta vision (${vision.placed} balises posées seulement)`));
  if (vision.control === 0 && minutes > 20) B(4, t("No control ward", "Aucune balise de contrôle"), t("You did not buy a single control ward. For 75 gold it gives lasting vision around dragon or Baron and removes the enemy's.", "Tu n'as acheté aucune balise de contrôle. Pour 75 or, elle donne une vision durable autour du dragon ou du Baron et retire celle de l'adversaire."), t("buying control wards (none this game)", "l'achat de balises de contrôle (aucune cette partie)"));
  else if (vision.control >= (support ? Math.max(4, minutes / 6) : 3)) G(3, t("Control wards", "Balises de contrôle"), t(`${vision.control} control wards bought.`, `${vision.control} balises de contrôle achetées.`), t(`your ${vision.control} control wards`, `tes ${vision.control} balises de contrôle`));
  // Fights and damage.
  if (shares.kp >= 0.65 && teamKills >= 12) G(6, t("Always in the fights", "Présent dans les combats"), t(`You took part in ${pc(shares.kp)} of your team's kills.`, `Tu as participé à ${pc(shares.kp)} des kills de ton équipe.`), t(`being in the fights (${pc(shares.kp)} of your team's kills)`, `ta présence dans les combats (${pc(shares.kp)} des kills de ton équipe)`));
  else if (shares.kp < 0.35 && teamKills >= 15) B(6, t("Away from the fights", "Loin des combats"), t(`You took part in only ${pc(shares.kp)} of your team's ${teamKills} kills. Watch the timers: be on your way 30 seconds before a dragon or a Baron.`, `Tu n'as participé qu'à ${pc(shares.kp)} des ${teamKills} kills de ton équipe. Surveille les chronos : sois en route 30 secondes avant un dragon ou un Baron.`), t(`being in the fights (only ${pc(shares.kp)} of your team's kills)`, `ta présence dans les combats (${pc(shares.kp)} des kills de ton équipe seulement)`));
  if (!support && shares.dmg >= 0.3) G(6, t("Main damage dealer", "Principale source de dégâts"), t(`${pc(shares.dmg)} of your team's damage to champions (${k1(me.totalDamageDealtToChampions)}).`, `${pc(shares.dmg)} des dégâts de ton équipe aux champions (${k1(me.totalDamageDealtToChampions)}).`), t(`your damage (${pc(shares.dmg)} of your team's)`, `tes dégâts (${pc(shares.dmg)} de ceux de ton équipe)`));
  else if (["MIDDLE", "BOTTOM", "TOP"].includes(me.teamPosition) && shares.dmg < 0.15 && minutes > 15) B(6, t("Low damage", "Peu de dégâts"), t(`${pc(shares.dmg)} of your team's damage for ${pc(shares.gold)} of its gold. In fights, hit the closest target you can reach safely rather than waiting for the perfect one.`, `${pc(shares.dmg)} des dégâts de ton équipe pour ${pc(shares.gold)} de son or. En combat, tape la cible la plus proche que tu peux atteindre sans risque plutôt que d'attendre la cible idéale.`), t(`your damage (${pc(shares.dmg)} of your team's)`, `tes dégâts (${pc(shares.dmg)} de ceux de ton équipe)`));
  // Objectives.
  const ours = tl.monsters.filter((e) => e.team === team), there = ours.filter((e) => e.by === myId || e.assists.includes(myId));
  if (ours.length >= 3 && there.length / ours.length >= 0.6) G(4, t("On the objectives", "Présent sur les objectifs"), t(`You were there for ${there.length} of your team's ${ours.length} epic monsters.`, `Tu étais là sur ${there.length} des ${ours.length} monstres épiques de ton équipe.`), t(`being at the objectives (${there.length} of ${ours.length} epic monsters)`, `ta présence sur les objectifs (${there.length} monstres épiques sur ${ours.length})`));
  else if (ours.length >= 3 && there.length / ours.length < 0.3) B(4, t("Missing on objectives", "Absent des objectifs"), t(`You were there for ${there.length} of your team's ${ours.length} epic monsters.`, `Tu n'étais là que sur ${there.length} des ${ours.length} monstres épiques de ton équipe.`), t(`being at the objectives (${there.length} of ${ours.length} epic monsters)`, `ta présence sur les objectifs (${there.length} monstres épiques sur ${ours.length})`));
  if ((me.damageDealtToTurrets ?? 0) >= 6000) G(3, t("Pressure on towers", "Pression sur les tours"), t(`${k1(me.damageDealtToTurrets ?? 0)} damage to towers: kills only matter once they become structures.`, `${k1(me.damageDealtToTurrets ?? 0)} dégâts aux tours : les kills ne comptent que s'ils se transforment en structures.`), t(`your pressure on towers (${k1(me.damageDealtToTurrets ?? 0)} damage)`, `ta pression sur les tours (${k1(me.damageDealtToTurrets ?? 0)} dégâts)`));
  // Placement on objectives: the enemy takes one while the player is alive and far from it.
  const PIT: Record<string, [number, number]> = { BARON_NASHOR: [5007, 10471], RIFTHERALD: [5007, 10471], ATAKHAN: [5007, 10471], DRAGON: [9866, 4414] };
  const away = tl.monsters.filter((e) => e.team !== team && e.team !== 0 && PIT[e.kind]).flatMap((e) => {
    const [x, y] = e.x && e.y ? [e.x, e.y] : PIT[e.kind];
    const here = posAt(myId, e.t), d = dist(here, x, y);
    if (!here || d == null || d < 6500 || deaths.some((k) => e.t - k.t >= 0 && e.t - k.t < 50_000)) return [];
    const big = e.kind === "BARON_NASHOR" || e.kind === "ATAKHAN" || e.sub === "ELDER_DRAGON";
    const there = alliesAround(x, y, e.t).filter((a) => a <= 3500).length;
    if (!big && there < 2) return []; // nobody contested a small objective: being elsewhere can be the right trade
    return [{ t: e.t, big, there, name: monster(e.kind, e.sub), zone: zoneOf(here[0], here[1], team) }];
  });
  if (away.some((o) => o.big) || away.length >= 2) {
    const line = (o: (typeof away)[number]) => t(`${o.name} at ${clock(o.t)}: you were in ${zoneName(o.zone, lang)}${o.there >= 2 ? ` while ${o.there} teammates were there` : ""}`, `${o.name} à ${clock(o.t)} : tu étais dans ${zoneName(o.zone, lang)}${o.there >= 2 ? ` alors que ${o.there} alliés étaient sur place` : ""}`);
    B(away.some((o) => o.big) ? 8 : 6, t("Far from the objectives", "Loin des objectifs"),
      t(`The enemy took ${away.length} objective${away.length > 1 ? "s" : ""} while you were alive and too far to matter. ${away.map(line).join("; ")}. An objective is played 40 seconds before it starts: push your wave, then walk over.`,
        `L'adversaire a pris ${away.length} objectif${away.length > 1 ? "s" : ""} pendant que tu étais en vie mais trop loin pour peser. ${away.map(line).join(" ; ")}. Un objectif se joue 40 secondes avant : pousse ta vague, puis rejoins.`),
      t(`your positioning on objectives (${away[0].name} at ${clock(away[0].t)}: you were in ${zoneName(away[0].zone, lang)})`, `ton placement sur les objectifs (${away[0].name} à ${clock(away[0].t)} : tu étais dans ${zoneName(away[0].zone, lang)})`));
  }
  // The game as a whole.
  const maxLead = Math.max(...teamDiff), minLead = Math.min(...teamDiff);
  if (!me.win && maxLead >= 3500) B(8, t("A lead that slipped away", "Une avance qui s'est échappée"), t(`Your team was ${signed(maxLead)} gold ahead at ${teamDiff.indexOf(maxLead)} min and lost. With a lead, group for the next objective instead of looking for isolated kills.`, `Ton équipe avait ${signed(maxLead)} or d'avance à ${teamDiff.indexOf(maxLead)} min et a perdu. Avec une avance, groupez-vous pour le prochain objectif au lieu de chercher des kills isolés.`), t(`playing with a lead (${signed(maxLead)} gold at ${teamDiff.indexOf(maxLead)} min, then the loss)`, `le jeu en avance (${signed(maxLead)} or à ${teamDiff.indexOf(maxLead)} min, puis la défaite)`));
  if (me.win && minLead <= -3500) G(7, t("Comeback", "Remontée"), t(`Your team was ${signed(minLead)} gold down at ${teamDiff.indexOf(minLead)} min and still won.`, `Ton équipe avait ${signed(minLead)} or de retard à ${teamDiff.indexOf(minLead)} min et a quand même gagné.`), t(`the comeback (${signed(minLead)} gold at ${teamDiff.indexOf(minLead)} min)`, `la remontée (${signed(minLead)} or à ${teamDiff.indexOf(minLead)} min)`));
  // First blood.
  const fb = tl.kills[0];
  if (fb) {
    const z = zoneName(zoneOf(fb.x, fb.y, team), lang);
    if (fb.killer === myId) G(4, t("First blood", "Premier sang"), t(`You got the first kill at ${clock(fb.t)}, in ${z}.`, `Tu as fait le premier kill à ${clock(fb.t)}, dans ${z}.`), t(`first blood at ${clock(fb.t)}`, `le premier sang à ${clock(fb.t)}`));
    else if (fb.assists.includes(myId)) G(2, t("In on first blood", "Présent sur le premier sang"), t(`You assisted the first kill at ${clock(fb.t)}, in ${z}.`, `Tu as assisté le premier kill à ${clock(fb.t)}, dans ${z}.`), t("being in on first blood", "ta présence sur le premier sang"));
    else if (fb.victim === myId) B(4, t("Gave first blood", "Premier sang donné"), t(`You died first, at ${clock(fb.t)}, in ${z}. The first minutes set the lane: play them around your wave, not for the kill.`, `Tu es mort en premier, à ${clock(fb.t)}, dans ${z}. Les premières minutes installent la lane : joue-les autour de ta vague, pas pour le kill.`), t(`your early game (first blood given at ${clock(fb.t)})`, `ton début de partie (premier sang donné à ${clock(fb.t)})`));
  }
  if (worst) B(5, t("Your weakest stretch", "Ton passage le plus faible"), t(`From ${worst.from} to ${worst.to} min you lost ${k1(-worst.swing)} gold on ${foeName}${worst.deaths ? ` (${worst.deaths} death${worst.deaths > 1 ? "s" : ""})` : ""}. Watch that part of the replay first.`, `De ${worst.from} à ${worst.to} min tu as perdu ${k1(-worst.swing)} or sur ${foeName}${worst.deaths ? ` (${worst.deaths} mort${worst.deaths > 1 ? "s" : ""})` : ""}. C'est le passage à revoir en priorité dans le replay.`), t(`minutes ${worst.from} to ${worst.to}, where you lost ${k1(-worst.swing)} gold`, `le passage de ${worst.from} à ${worst.to} min, où tu as perdu ${k1(-worst.swing)} or`));

  good.sort((a, b) => b.weight - a.weight);
  bad.sort((a, b) => b.weight - a.weight);
  // One line that says how the game went, the player's best point and the first thing to fix, each with its number.
  const shape = me.win
    ? minLead <= -3500 ? t("A win from behind", "Victoire arrachée") : minLead >= -1000 && maxLead >= 5000 ? t("A win in control", "Victoire maîtrisée") : t("A contested win", "Victoire disputée")
    : maxLead >= 3500 ? t("A loss that was avoidable", "Défaite évitable") : maxLead <= 1000 && minLead <= -5000 ? t("A one-sided loss", "Défaite à sens unique") : t("A contested loss", "Défaite disputée");
  const verdict = [
    `${shape}.`,
    good[0] ? t(` Your best point: ${good[0].gist}.`, ` Ton point fort : ${good[0].gist}.`) : "",
    bad[0] ? t(` Fix first: ${bad[0].gist}.`, ` À corriger en premier : ${bad[0].gist}.`) : t(" Nothing to fix stands out.", " Rien de net à corriger."),
  ].join("");

  return { minutes, me, foe, myId, team, teamDiff, duel, phases, deaths, kills, assists, events, vision, shares, cs10, worst, verdict, good, bad, badges: badges(me, ps, minutes, lang) };
}
