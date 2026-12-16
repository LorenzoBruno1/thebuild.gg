import Link from "next/link";
import { LiveWatch } from "./LiveWatch";
import { splashSrc } from "@/lib/skins";

type Props = {
  name: string; tag: string; icon?: string; profile: string; retry: string;
  /** The champion and skin of the player's own banner, when they chose one. */
  art?: { champion: string; skin: number };
  labels: { kicker: string; title: string; text: string; watching: string; profile: string; retry: string };
};

/** The live tab of a player who is not playing: a calm full-height screen over their banner art, not an error. */
export function NotInGame({ name, tag, icon, profile, retry, art, labels }: Props) {
  return (
    <main className="idle-stage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {/* The whole splash, not the "centered" banner crop: full screen, that crop is a blurry close-up of part of the art. */}
      <img aria-hidden alt="" src={splashSrc(art?.champion ?? "Lillia", art?.skin ?? 0)} className="idle-art" />
      <div aria-hidden className="idle-veil" />
      <div className="idle-card rise">
        <span className="idle-avatar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {icon && <img src={icon} alt="" width={84} height={84} />}
          <i aria-hidden />
        </span>
        <p className="cap mt-5 text-[11px] font-bold tracking-[0.18em] text-mute">{labels.kicker}</p>
        <h1 className="mt-2 text-balance text-[30px] font-extrabold leading-tight tracking-tight sm:text-[38px]">
          {name}<span className="ml-2 text-[0.55em] font-semibold text-mute">#{tag}</span>
        </h1>
        <p className="mt-1 text-[19px] font-bold text-ink/90">{labels.title}</p>
        <p className="mx-auto mt-3 max-w-[30rem] text-[15px] leading-relaxed text-mute">{labels.text}</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href={profile} className="btn-grad inline-flex h-11 items-center rounded-full px-6 text-[15px] font-bold">{labels.profile}</Link>
          <a href={retry} className="inline-flex h-11 items-center rounded-full bg-white/[0.07] px-6 text-[15px] font-bold text-ink ring-1 ring-white/15 hover:bg-white/[0.13]">{labels.retry}</a>
        </div>
        <p className="mt-6 inline-flex items-center gap-2 text-[12px] text-mute">
          <span aria-hidden className="idle-dot" />{labels.watching}
        </p>
      </div>
      <LiveWatch />
    </main>
  );
}
