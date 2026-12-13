import { antiHeal, championByKey, item as ddItem, itemIdByName, profiles } from "@/lib/dd";
import { ANSWERS, answerFor, fedEnemies, threatAnswers, threatTraits, type Why } from "@/lib/adapt";
import { itemText } from "@/lib/items";
import { buildScore, judgeBuild, rated, type BuildScore } from "@/lib/buildScore";
import type { Line } from "@/lib/profile";
import type { Lang } from "@/lib/i18n";
import { getTimeline, type Match, type MatchPlayer, type Timeline } from "@/lib/riot";

/** One finished item of a player: when it was completed (ms of game time, null if the timeline missed it). */
export type Done = { item: number; t: number | null };
/** One of my items, judged: v as in judgeBuild (1, 0.9, 0.5, 0, -1), why, and what we would have built instead. */
export type ReviewedItem = Done & { v: number; why: string; instead?: { item: number; why?: string } };
/** One point of the review, most important first. tone: good, bad or neutral. */
export type ReviewPoint = { tone: "good" | "bad" | "info"; title: string; text: string; items?: number[]; /** Points taken off the build score. */ minus?: number };
export type BuildReview = {
  /** The final score: the items, minus what the order, the timing and the comp cost. itemsPct: the items alone. */
  pct: number | null; itemsPct: number | null; minutes: number;
  mine: ReviewedItem[]; foe: Done[]; foeChamp?: string; foeName?: string;
  /** Average minute at which this champion finishes its 1st, 2nd... item (from our games). */
  pace: number[];
  recommended: number[];
  points: ReviewPoint[];
  /** Control wards and sweeper bought, for the minute line. */
  wards: { t: number; item: number }[];
};

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

/**
 * The full build review of one game: each finished item judged against the build this site recommends for the
 * game's comp, with the reason and the better pick; the order of the items; what happened in the game (a fed enemy,
 * stacked resistances, healing) and whether the build answered it. Nothing else counts: not the minute of a purchase,
 * not the wards, not the lane opponent's gold.
 */
export async function buildReview(m: Match, tl: Timeline, puuid: string, lang: Lang): Promise<BuildReview | null> {
  const fr = lang === "fr";
  const t = (en: string, f: string) => (fr ? f : en);
  const ps = m.info.participants;
  const meIdx = ps.findIndex((p) => p.puuid === puuid);
  if (meIdx < 0) return null;
  const me = ps[meIdx];
  const j = await judgeBuild(me, ps, lang);
  if (!j) return null;
  const { champ, data, rec, best, worth, unseen } = j;
  const name = (id: number) => itemText(id, lang)?.name ?? String(id);
  const pctS = (x: number) => `${Math.round(x * 100)} %`;

  const foeIdx = me.teamPosition ? ps.findIndex((p) => p.teamId !== me.teamId && p.teamPosition === me.teamPosition) : -1;
  const foe: MatchPlayer | undefined = foeIdx >= 0 ? ps[foeIdx] : undefined;
  const foeChamp = foe ? championByKey(foe.championId) : null;

  // Finished items still in the inventory at the end, each with the minute it was first bought (participant ids are 1 to 10, in order).
  const finished = (p: MatchPlayer, idx: number): Done[] => {
    const inv = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter((id) => id && rated(id));
    const at = (id: number) => tl.items.find((e) => e.by === idx + 1 && e.item === id)?.t ?? null;
    return inv.map((item) => ({ item, t: at(item) })).sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));
  };
  const mineDone = finished(me, meIdx);
  const foeDone = foe ? finished(foe, foeIdx) : [];
  const isBoots = (id: number) => best.boots?.item === id || data.boots.some((b) => b.item === id) || (itemText(id, "en")?.name ?? "").includes("Boots") || (itemText(id, "en")?.name ?? "").includes("Greaves") || (itemText(id, "en")?.name ?? "").includes("Treads");

  // What we would have built: the recommended slots, in order, plus the items this comp triggers.
  const slots = best.slots;
  const recommended = [...slots.map((s) => s.item), ...(best.boots ? [best.boots.item] : [])];
  const have = new Set(mineDone.map((d) => d.item));
  const missing = slots.filter((s) => !have.has(s.item) && !s.swaps.some((w) => have.has(w.item)));
  const share = (id: number) => (data.items ?? []).find((o) => o.item === id)?.share ?? 0;
  const activeOf = (id: number) => rec.picks.active.find((a) => a.item === id);

  let spare = 0;
  const mine: ReviewedItem[] = mineDone.map((d) => {
    const v = worth(d.item);
    const slot = slots.find((s) => s.item === d.item), swapOf = slots.find((s) => s.swaps.some((w) => w.item === d.item));
    const act = activeOf(d.item);
    let why: string;
    if (v < 0) why = t("Too new for our games: not rated.", "Trop récent pour nos parties : pas noté.");
    else if (v >= 1) why = act ? act.reason : slot?.adapted ? slot.adapted : isBoots(d.item) ? t("The boots we recommend here.", "Les bottes conseillées ici.") : t(`In the build we recommend for ${champ.name} in this game.`, `Dans le build conseillé pour ${champ.name} dans cette partie.`);
    else if (v >= 0.9 && swapOf) why = t(`A good alternative to ${name(swapOf.item)}.`, `Une bonne alternative à ${name(swapOf.item)}.`) + (swapOf.swaps.find((w) => w.item === d.item)?.text ? ` ${swapOf.swaps.find((w) => w.item === d.item)!.text}` : "");
    else if (v >= 0.5) why = t(`A common pick on ${champ.name} (${pctS(share(d.item) || 0.1)} of games), but not the best against this comp.`, `Un choix courant sur ${champ.name} (${pctS(share(d.item) || 0.1)} des parties), mais pas le meilleur contre cette compo.`);
    else why = share(d.item) > 0 ? t(`Rare on ${champ.name}: ${pctS(share(d.item))} of our games.`, `Rare sur ${champ.name} : ${pctS(share(d.item))} de nos parties.`) : t(`Almost never built on ${champ.name} in our games.`, `Presque jamais fait sur ${champ.name} dans nos parties.`);
    // The better pick: the next recommended item the player did not build.
    let instead: ReviewedItem["instead"];
    if (v >= 0 && v < 0.9 && !isBoots(d.item) && missing[spare]) {
      const s = missing[spare++];
      const a = activeOf(s.item);
      instead = { item: s.item, why: a?.reason ?? s.adapted ?? (share(s.item) ? t(`built in ${pctS(share(s.item))} of ${champ.name} games`, `fait dans ${pctS(share(s.item))} des parties de ${champ.name}`) : undefined) };
    }
    return { ...d, v, why, instead };
  });
  const judged = mine.filter((x) => x.v >= 0);
  const itemsPct = judged.length ? Math.round((100 * judged.reduce((n, x) => n + x.v, 0)) / judged.length) : null;

  const points: ReviewPoint[] = [];
  // Items the comp called for and the player skipped (anti-heal, armour against an all-AD team...).
  let missed = 0;
  for (const a of rec.picks.active) {
    if (have.has(a.item)) points.push({ tone: "good", title: t(`${name(a.item)}: well spotted`, `${name(a.item)} : bien vu`), text: a.reason, items: [a.item] });
    else points.push({ tone: "bad", title: t(`No ${name(a.item)} against this comp`, `Pas de ${name(a.item)} contre cette compo`), text: a.reason, items: [a.item], minus: missed++ < 2 ? 15 : 0 });
  }
  for (const x of mine) if (x.instead && x.v < 0.5) points.push({ tone: "bad", title: t(`${name(x.item)} instead of ${name(x.instead.item)}`, `${name(x.item)} au lieu de ${name(x.instead.item)}`), text: `${x.why}${x.instead.why ? ` ${t("Better here:", "Mieux ici :")} ${name(x.instead.item)}, ${x.instead.why}.` : ""}`, items: [x.item, x.instead.item] });

  // First item: the one that gives the first power spike. Compared with how it does in our games.
  const core = mine.filter((x) => !isBoots(x.item) && x.t != null);
  const first = core[0];
  // When the player's first item does at least as well in our games as the usual one, the order is not held against them.
  let firstOk = false;
  if (first && data.firstItem?.length) {
    const mineFirst = data.firstItem.find((o) => o.item === first.item), top = data.firstItem[0];
    firstOk = top.item === first.item || (!!mineFirst && mineFirst.games >= 50 && mineFirst.winRate >= top.winRate);
    if (top.item !== first.item && top.games >= 50) {
      points.push({
        tone: mineFirst && mineFirst.winRate >= top.winRate ? "good" : mineFirst && mineFirst.winRate >= top.winRate - 0.01 ? "info" : "bad",
        title: t(`First item: ${name(first.item)} rather than ${name(top.item)}`, `Premier objet : ${name(first.item)} plutôt que ${name(top.item)}`),
        text: mineFirst
          ? t(`On ${champ.name}, ${name(top.item)} first wins ${pctS(top.winRate)} of ${top.games} games; ${name(first.item)} first, ${pctS(mineFirst.winRate)} of ${mineFirst.games}.`, `Sur ${champ.name}, ${name(top.item)} en premier gagne ${pctS(top.winRate)} de ${top.games} parties ; ${name(first.item)} en premier, ${pctS(mineFirst.winRate)} de ${mineFirst.games}.`)
          : t(`${name(top.item)} is the first item in ${pctS(top.share)} of ${champ.name} games; ${name(first.item)} first almost never.`, `${name(top.item)} est le premier objet dans ${pctS(top.share)} des parties de ${champ.name} ; ${name(first.item)} en premier, presque jamais.`),
        items: [first.item, top.item],
        minus: mineFirst && mineFirst.winRate >= top.winRate - 0.01 ? 0 : 10,
      });
    }
  }
  // Order: two recommended items finished the other way round.
  const order = core.map((x) => ({ ...x, k: slots.findIndex((s) => s.item === x.item || s.swaps.some((w) => w.item === x.item)) })).filter((x) => x.k >= 0);
  for (let i = 1; i < order.length; i++) {
    const prev = order[i - 1], cur = order[i];
    if (cur.k < prev.k && !(firstOk && i === 1)) {
      points.push({ tone: "info", title: t(`${name(prev.item)} before ${name(cur.item)}`, `${name(prev.item)} avant ${name(cur.item)}`), text: t(`The recommended order puts ${name(cur.item)} first: it is the bigger spike for ${champ.name}. Finished at ${mmss(cur.t!)}, it came ${mmss(cur.t! - prev.t!)} later than it could have.`, `L'ordre conseillé met ${name(cur.item)} d'abord : c'est le plus gros pic de puissance de ${champ.name}. Fini à ${mmss(cur.t!)}, il est arrivé ${mmss(cur.t! - prev.t!)} plus tard qu'il aurait pu.`), items: [cur.item, prev.item], minus: 5 });
      break;
    }
  }
  // The minute an item is finished is not judged: it depends on when the player could go back to base (a dragon taken first makes
  // the purchase later and the game better). The pace of our games stays on the minute line as a landmark, without a verdict.
  const pace = data.pace ?? [];
  // Control wards and sweeper bought, for the minute line.
  const pinks = tl.items.filter((e) => e.by === meIdx + 1 && e.item === 2055);
  const lens = tl.items.find((e) => e.by === meIdx + 1 && e.item === 3364);
  // Wards, the sweeper and the lane opponent's gold are not part of the verdict: the build is judged on two things only,
  // the right items for this enemy team and the right order. The wards stay on the minute line, as facts.
  // What happened in the game, and whether the build answered it. Each situation names the minute and the fact, then the purchase it called for.
  const foesIdx = ps.map((p, i) => ({ p, i })).filter(({ p }) => p.teamId !== me.teamId);
  const pool = (why: Why) => new Set(ANSWERS[why].flatMap((n) => { const id = itemIdByName(n); return id === undefined ? [] : [id]; }));
  // My answer of one kind: bought at some point, or still in the inventory at the end.
  const bought = (ids: Set<number>) => tl.items.find((e) => e.by === meIdx + 1 && ids.has(e.item)) ?? (mineDone.find((d) => ids.has(d.item)) && { t: mineDone.find((d) => ids.has(d.item))!.t ?? 0, item: mineDone.find((d) => ids.has(d.item))!.item });
  const named = new Set(points.flatMap((p) => p.items ?? []));
  const kGold = (g: number) => `${(Math.round(g / 100) / 10).toLocaleString(fr ? "fr-FR" : "en-US")}k`;
  const whyText: Record<Why, [string, string]> = {
    armor: ["armor against their physical damage", "de l'armure contre ses dégâts physiques"], mr: ["magic resist against their spells", "de la résistance magique contre ses sorts"],
    antiheal: ["cuts healing by 40%", "coupe les soins de 40 %"], pen: ["cuts through resistances", "traverse les résistances"], tenacity: ["tenacity", "de la ténacité"],
  };
  // An answer counts against the build from this play rate on the champion; under the second one it is not even mentioned.
  const SURE = 0.1, MAYBE = 0.04;
  // 1. An enemy took over: the build had to answer that champion.
  let unanswered = 0;
  for (const f of fedEnemies(tl.frames, foesIdx.map((x) => x.i))) {
    const c = championByKey(ps[f.idx].championId);
    const main = c && threatAnswers(data, c, profiles, itemIdByName).find((a) => !a.boots);
    if (!c || !main || named.has(main.item)) continue;
    const got = bought(pool(main.why));
    const fact = t(`From ${f.minute} min, ${c.name} had over 2.5k gold more than the game's average (up to ${kGold(f.lead)}).`, `Dès ${f.minute} min, ${c.name} avait plus de 2,5k d'or d'avance sur la moyenne de la partie (jusqu'à ${kGold(f.lead)}).`);
    named.add(main.item);
    if (got) points.push({ tone: "good", title: t(`${c.name} was fed: you answered with ${name(got.item)}`, `${c.name} était feed : tu as répondu avec ${name(got.item)}`), text: `${fact} ${t(`${name(got.item)} at ${mmss(got.t)}: ${whyText[main.why][0]}.`, `${name(got.item)} à ${mmss(got.t)} : ${whyText[main.why][1]}.`)}`, items: [got.item] });
    // Held against the build only when the answer is a real habit of this champion's players; a rarer one is offered as an idea, a marginal one not at all.
    else if (main.rate >= SURE) points.push({ tone: "bad", title: t(`${c.name} was fed: ${name(main.item)} was the answer`, `${c.name} était feed : il fallait ${name(main.item)}`), text: `${fact} ${t(`${name(main.item)}: ${whyText[main.why][0]}. ${pctS(main.rate)} of ${champ.name} players build it.`, `${name(main.item)} : ${whyText[main.why][1]}. ${pctS(main.rate)} des joueurs de ${champ.name} le font.`)}`, items: [main.item], minus: unanswered++ < 1 ? 10 : 5 });
    else if (main.rate >= MAYBE) points.push({ tone: "info", title: t(`${c.name} was the enemy to answer`, `${c.name} était l'ennemi à contrer`), text: `${fact} ${t(`An option: ${name(main.item)} (${whyText[main.why][0]}), built by ${pctS(main.rate)} of ${champ.name} players.`, `Une piste : ${name(main.item)} (${whyText[main.why][1]}), fait par ${pctS(main.rate)} des joueurs de ${champ.name}.`)}`, items: [main.item] });
  }
  // 2. They stacked the resistance against my damage: penetration.
  const myAp = profiles[champ.id]?.apShare ?? 0.5;
  if (myAp >= 0.6 || myAp <= 0.4) {
    const stat = myAp >= 0.6 ? "Magic Resist" : "Armor";
    const walls = tl.items.filter((e) => foesIdx.some((x) => x.i + 1 === e.by) && rated(e.item) && !isBoots(e.item) && (ddItem(e.item)?.stats ?? []).some((x) => x.includes(stat))).sort((x, y) => x.t - y.t);
    const pen = answerFor(data, "pen", itemIdByName);
    if (walls.length >= 3 && new Set(walls.map((e) => e.by)).size >= 2 && pen && pen.rate >= SURE && !named.has(pen.item)) {
      const got = bought(pool("pen"));
      const what = myAp >= 0.6 ? t("magic resist", "résistance magique") : t("armor", "armure");
      const fact = t(`By ${mmss(walls[2].t)} they had ${walls.length >= 4 ? "at least " : ""}three ${what} items (${walls.length} by the end).`, `À ${mmss(walls[2].t)}, ils avaient déjà trois objets de ${what} (${walls.length} à la fin).`);
      if (got) points.push({ tone: "good", title: t(`They stacked ${what}: ${name(got.item)} was the right call`, `Ils ont pris de la ${what} : ${name(got.item)}, bien vu`), text: fact, items: [got.item] });
      else points.push({ tone: "bad", title: t(`They stacked ${what}: ${name(pen.item)} was missing`, `Ils ont pris de la ${what} : il manquait ${name(pen.item)}`), text: `${fact} ${t(`${name(pen.item)}: ${whyText.pen[0]}.`, `${name(pen.item)} : ${whyText.pen[1]}.`)}`, items: [pen.item, ...walls.slice(0, 3).map((e) => e.item)], minus: 8 });
    }
  }
  // 3. Their richest player heals (and did not feed: more kills than deaths), and there is no anti-heal anywhere on my team.
  const rich = [...foesIdx].sort((x, y) => y.p.goldEarned - x.p.goldEarned).slice(0, 1).filter((x) => x.p.kills >= x.p.deaths);
  const healer = rich.map((x) => ({ ...x, c: championByKey(x.p.championId) })).find((x) => x.c && threatTraits(x.c, profiles).tags.includes("Healer"));
  const cut = answerFor(data, "antiheal", itemIdByName);
  if (healer?.c && cut && (cut.rate >= MAYBE || have.has(cut.item)) && !named.has(cut.item)) {
    const inv = (p: MatchPlayer) => [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5];
    const mineCut = bought(pool("antiheal")) ?? tl.items.find((e) => e.by === meIdx + 1 && antiHeal(e.item));
    const mateCut = ps.some((p) => p.teamId === me.teamId && p.puuid !== me.puuid && inv(p).some((id) => id && antiHeal(id)));
    const who = `${healer.c.name} (${healer.p.kills}/${healer.p.deaths}/${healer.p.assists}, ${kGold(healer.p.goldEarned)})`;
    if (mineCut) points.push({ tone: "good", title: t(`Anti-heal against ${healer.c.name}: well spotted`, `Anti-soin contre ${healer.c.name} : bien vu`), text: t(`${who} heals a lot; ${name(mineCut.item)} at ${mmss(mineCut.t)} cut it by 40%.`, `${who} se soigne beaucoup ; ${name(mineCut.item)} à ${mmss(mineCut.t)} a coupé ses soins de 40 %.`), items: [mineCut.item] });
    else if (!mateCut) points.push({ tone: cut.rate >= SURE ? "bad" : "info", title: t(`No anti-heal against ${healer.c.name}`, `Aucun anti-soin contre ${healer.c.name}`), text: t(`${who} heals a lot, and nobody on your team bought anti-heal. ${name(cut.item)}: ${whyText.antiheal[0]}.`, `${who} se soigne beaucoup, et personne dans ton équipe n'a pris d'anti-soin. ${name(cut.item)} : ${whyText.antiheal[1]}.`), items: [cut.item], minus: cut.rate >= SURE ? 10 : 0 });
  }
  const rank = { bad: 0, info: 1, good: 2 } as const;
  points.sort((x, y) => rank[x.tone] - rank[y.tone]);
  void unseen;
  const minus = points.reduce((n, p) => n + (p.minus ?? 0), 0);
  const pct = itemsPct == null ? null : Math.max(0, itemsPct - minus);
  return { wards: [...pinks, ...(lens ? [lens] : [])].map((e) => ({ t: e.t, item: e.item })), pct, itemsPct, minutes: m.info.gameDuration / 60, mine, foe: foeDone, foeChamp: foeChamp?.id, foeName: foeChamp?.name, pace, recommended, points };
}

/**
 * The profile's build score with the same rules as the game review: the items, minus late items, a weak order,
 * a comp item skipped and, for supports, control wards bought late. Falls back to the items alone when Riot
 * gives no minute-by-minute data for the game.
 */
export async function fullBuildScore(l: Line, cluster: string, lang: Lang = "en"): Promise<BuildScore | null> {
  const items = await buildScore(l);
  if (!items) return null;
  // Without the timeline only the items would be judged (wards, order and timing unseen): that score is nearly always
  // 100 %, so none is shown rather than a flattering one.
  const base = null;
  const all = l.teams.flat();
  if (all.length !== 10 || all.some((p) => !p.participantId)) return base;
  const tl = await getTimeline(cluster, l.id).catch(() => null);
  if (!tl || tl.frames.length < 4) return base;
  const ordered = [...all].sort((a, b) => a.participantId! - b.participantId!);
  const m: Match = { metadata: { matchId: l.id }, info: { gameCreation: 0, gameDuration: Math.round(l.minutes * 60), queueId: l.queue, participants: ordered } };
  const r = await buildReview(m, tl, l.me.puuid, lang).catch(() => null);
  if (!r || r.pct == null) return base;
  return { ...items, pct: r.pct, perfect: r.pct === 100 };
}
