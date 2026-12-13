"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

type Champ = { id: string; name: string };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");

/**
 * Foot of a rune page: type a champion's name and jump to that champion's rune page.
 */
export function RuneChampSearch({ champions, fr }: { champions: Champ[]; fr: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const k = norm(q);
    if (!k) return [];
    const starts = champions.filter((c) => norm(c.name).startsWith(k) || norm(c.id).startsWith(k));
    const inside = champions.filter((c) => !starts.includes(c) && (norm(c.name).includes(k) || norm(c.id).includes(k)));
    return [...starts, ...inside].slice(0, 8);
  }, [q, champions]);

  return (
    <section className="rn-find">
      <div className="rn-find-say">
        <h3>{fr ? "Et ton champion ?" : "What about your champion?"}</h3>
        <p>{fr ? "Cherche-le pour voir ses runes : la page complète, rôle par rôle." : "Look it up to see its runes: the full page, role by role."}</p>
      </div>
      <form className="rn-find-form" role="search" onSubmit={(e) => { e.preventDefault(); if (q && shown[0]) router.push(`/runes/${shown[0].id}`); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={fr ? "Nom du champion" : "Champion name"} aria-label={fr ? "Chercher un champion" : "Search a champion"} autoComplete="off" />
      </form>
      {!q.trim() ? null : shown.length === 0 ? (
        <p className="rn-find-none">{fr ? `Aucun champion ne correspond à « ${q} ».` : `No champion matches “${q}”.`}</p>
      ) : (
        <ul className="rn-find-list">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/runes/${c.id}`} title={fr ? `Runes de ${c.name}` : `${c.name} runes`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/dd/champion/${c.id}.webp`} alt="" width={44} height={44} loading="lazy" />
                <span>{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
