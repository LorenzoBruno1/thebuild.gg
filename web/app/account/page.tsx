import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/AccountForm";
import { Header } from "@/components/Header";
import { allChampions, ddVersion } from "@/lib/dd";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { REGIONS, regionInfo, riotIdSlug } from "@/lib/regions";
import { getSummoner } from "@/lib/riot";
import { devLoginAllowed, getSession, rsoEnabled } from "@/lib/session";
import { skinsOf } from "@/lib/skins";
import { getPrefs } from "@/lib/userPrefs";

const T = dict(
  {
    title: "My account",
    intro: "Sign in with your Riot account to customise your thebuild.gg profile: the banner art and a short note under your name.",
    signIn: "Sign in with Riot",
    why: "Riot Sign-On proves the account is yours. We only receive your Riot ID: never your password or email.",
    soon: "Sign-in opens soon: we are waiting for Riot to approve thebuild.gg.",
    devTitle: "Dev mode: fake sign-in",
    devText: "Local dev server only, without RSO credentials. Sign in as any Riot ID, no password. This form does not exist in production.",
    riotId: "Riot ID", region: "Server", go: "Sign in (dev)",
    signedAs: "Signed in as", dev: "dev session", profile: "View my profile", signOut: "Sign out",
    errors: {
      riotid: "That's not a Riot ID (Name#TAG).", notfound: "No account has that Riot ID on this server.", busy: "Riot's servers are busy. Try again in a few seconds.",
      riot: "Riot didn't answer. Try again.", state: "The sign-in link expired or was opened twice. Start again.", denied: "Sign-in was cancelled.",
      unavailable: "Sign-in isn't available yet.", config: "Sign-in isn't configured on this server.",
    } as Record<string, string>,
  },
  {
    fr: {
      title: "Mon compte",
      intro: "Connecte-toi avec ton compte Riot pour personnaliser ton profil thebuild.gg : l'image de la bannière et une courte note sous ton nom.",
      signIn: "Se connecter avec Riot",
      why: "Riot Sign-On prouve que le compte est bien le tien. Nous recevons seulement ton Riot ID : jamais ton mot de passe ni ton e-mail.",
      soon: "La connexion ouvre bientôt : nous attendons que Riot valide thebuild.gg.",
      devTitle: "Mode dev : connexion simulée",
      devText: "Uniquement sur un serveur de dev local, sans identifiants RSO. Connecte-toi avec n'importe quel Riot ID, sans mot de passe. Ce formulaire n'existe pas en production.",
      riotId: "Riot ID", region: "Serveur", go: "Se connecter (dev)",
      signedAs: "Connecté en tant que", dev: "session de dev", profile: "Voir mon profil", signOut: "Se déconnecter",
      errors: {
        riotid: "Ce n'est pas un Riot ID (Pseudo#TAG).", notfound: "Aucun compte n'a ce Riot ID sur ce serveur.", busy: "Les serveurs de Riot sont surchargés. Réessaie dans quelques secondes.",
        riot: "Riot n'a pas répondu. Réessaie.", state: "Le lien de connexion a expiré ou a été ouvert deux fois. Recommence.", denied: "Connexion annulée.",
        unavailable: "La connexion n'est pas encore disponible.", config: "La connexion n'est pas configurée sur ce serveur.",
      },
    },
  },
);

const PANEL = "rounded-lg glass ring-1 ring-white/[0.08]";
const BTN = "inline-flex h-10 items-center rounded-full px-5 text-sm font-bold";

export async function generateMetadata(): Promise<Metadata> {
  return { title: T[await getLang()].title, robots: { index: false, follow: false } };
}

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const lang = await getLang();
  const t = T[lang];
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? t.errors[sp.error] : undefined;
  const s = await getSession();

  if (!s) {
    const rso = rsoEnabled(), dev = devLoginAllowed();
    return (
      <>
        <Header />
        <main className="mx-auto max-w-[640px] space-y-3 px-3 pb-12 pt-8 sm:px-6">
          <section className={`${PANEL} rise space-y-4 p-6`}>
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{t.title}</h1>
            <p className="text-sm text-mute">{t.intro}</p>
            {error && <p role="alert" className="rounded bg-enemy/10 px-3 py-2 text-sm text-enemy ring-1 ring-enemy/30">{error}</p>}
            {rso ? (
              <a href="/api/auth/login?next=/account" className={`btn-grad ${BTN}`}>{t.signIn}</a>
            ) : (
              <p className="flex flex-wrap items-center gap-3">
                <span aria-disabled className={`${BTN} cursor-not-allowed bg-white/5 text-mute ring-1 ring-white/10`}>{t.signIn}</span>
                <span className="text-xs text-mute">{t.soon}</span>
              </p>
            )}
            <p className="text-xs text-mute">{t.why}</p>
          </section>
          {dev && (
            <section className="rise space-y-3 rounded-lg border border-dashed border-amber-400/50 bg-amber-400/[0.04] p-5">
              <h2 className="cap text-xs font-bold text-amber-300">{t.devTitle}</h2>
              <p className="text-xs text-mute">{t.devText}</p>
              <form method="post" action="/api/auth/login" className="flex flex-wrap items-end gap-2">
                <label className="min-w-[12rem] flex-1">
                  <span className="cap mb-1 block text-[10px] font-bold text-label">{t.riotId}</span>
                  <input name="riotId" required placeholder="Name#TAG" autoComplete="off" className="h-10 w-full rounded-lg bg-white/5 px-3 text-sm text-ink ring-1 ring-white/10 focus:outline-none focus:ring-label" />
                </label>
                <label>
                  <span className="cap mb-1 block text-[10px] font-bold text-label">{t.region}</span>
                  <select name="region" defaultValue="euw" className="h-10 rounded-lg bg-white/5 px-2 text-sm text-ink ring-1 ring-white/10">
                    {REGIONS.map((r) => <option key={r[0]} value={r[0]} className="bg-[#151a17]">{r[3]}</option>)}
                  </select>
                </label>
                <button type="submit" className={`${BTN} bg-amber-300 text-black hover:bg-amber-200`}>{t.go}</button>
              </form>
            </section>
          )}
        </main>
      </>
    );
  }

  const reg = regionInfo(s.region);
  const [prefs, summoner] = await Promise.all([
    getPrefs(s.puuid),
    reg ? getSummoner(reg.platform, s.puuid).catch(() => null) : null,
  ]);
  const champions = allChampions();
  const skins = Object.fromEntries(champions.map((c) => [c.id, skinsOf(c.id, lang)]));
  const profile = `/player/${s.region}/${riotIdSlug(s.gameName, s.tagLine)}`;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-3 px-3 pb-12 pt-5 sm:px-6">
        <section className={`${PANEL} rise flex flex-wrap items-center gap-x-5 gap-y-3 p-5`}>
          <div className="min-w-0 flex-1">
            <h1 className="cap text-xs font-bold text-label">{t.title}</h1>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm text-mute">{t.signedAs}</span>
              <span className="text-xl font-extrabold tracking-tight">{s.gameName}</span>
              <span className="text-sm font-semibold text-mute">#{s.tagLine}</span>
              {reg && <span className="cap self-center rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-white/10">{reg.label}</span>}
              {s.dev && <span className="cap self-center rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-400/40">{t.dev}</span>}
            </p>
          </div>
          <Link href={profile} className={`${BTN} bg-white/5 text-ink ring-1 ring-white/10 hover:bg-white/10`}>{t.profile}</Link>
          <form method="post" action="/api/auth/logout">
            <button type="submit" className={`${BTN} text-mute ring-1 ring-white/10 hover:text-ink`}>{t.signOut}</button>
          </form>
        </section>
        <AccountForm champions={champions} skins={skins} gameName={s.gameName} tagLine={s.tagLine}
          icon={summoner ? `https://ddragon.leagueoflegends.com/cdn/${ddVersion}/img/profileicon/${summoner.profileIconId}.png` : undefined}
          initial={{ champion: prefs?.bannerChampion, skin: prefs?.bannerSkin, note: prefs?.note }} />
      </main>
    </>
  );
}
