import Link from "next/link";
type Kind = "item" | "rune" | "spell" | "champion";
/** Data Dragon icon from public/dd, converted to WebP at build. */
type Kind2 = Kind | "ability";
/** `tip`: the icon sits in a <Tip>, so the native title tooltip is dropped. */
export function Icon({ kind, id, alt, size = 32, className = "", tip, link }: { kind: Kind2; id: string | number; alt: string; size?: number; className?: string; tip?: boolean;
  /** Champion, rune and spell icons: wrap the icon in a link to that champion's build page, that rune's page or that spell's page. Not for an icon already inside a link or a button. */
  link?: boolean }) {
  if (link && kind === "champion") {
    return <Link href={`/build/${id}`} className="champ-link" aria-label={alt || String(id)}><Icon kind={kind} id={id} alt={alt} size={size} className={className} tip={tip} /></Link>;
  }
  if (link && kind === "rune") {
    return <Link href={`/rune/${id}`} className="rune-link" aria-label={alt || String(id)}><Icon kind={kind} id={id} alt={alt} size={size} className={className} tip={tip} /></Link>;
  }
  if (link && kind === "spell") {
    return <Link href={`/spell/${String(id).replace(/^Summoner/, "").toLowerCase()}`} className="rune-link" aria-label={alt || String(id)}><Icon kind={kind} id={id} alt={alt} size={size} className={className} tip={tip} /></Link>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/dd/${kind}/${id}.webp`}
      alt={alt}
      title={tip ? undefined : alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`shrink-0 rounded-xs bg-panel ${className}`}
    />
  );
}
