"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

/** The little picture before an entry: the rank's crest, or a star for an entry that is not a rank. */
function Mark({ id, star }: { id: string; star?: boolean }) {
  if (star) return <svg className="rk-star" aria-hidden viewBox="0 0 20 20" width="18" height="18"><path fill="currentColor" d="m10 1.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z" /></svg>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/rank-mini/${id.toLowerCase()}.svg`} alt="" width={20} height={16} />;
}

/**
 * The rank a page's numbers are read from: a button with the rank's mini crest, opening a small glass menu of every
 * rank (crest and name, the current one marked). Each entry is a link, so the page reloads its data for that rank.
 */
export function RankSelect({ value, options, label }: { value: string; options: { id: string; label: string; href: string; /** A star instead of a rank crest: an entry that is not a rank. */ star?: boolean; /** A caption shown above this entry, opening a group. */ group?: string }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const cur = options.find((o) => o.id === value);
  return (
    <div className="rk" ref={box}>
      <button type="button" className="rk-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`${label} : ${cur?.label ?? ""}`} onClick={() => setOpen((o) => !o)}>
        <Mark id={value} star={cur?.star} />
        <span>{cur?.label}</span>
        <svg aria-hidden viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 0.15s" }}><path d="m4 6 4 4 4-4" /></svg>
      </button>
      {open && (
        <div className="rk-menu menu-out" role="menu" aria-label={label}>
          {options.map((o, i) => (
            <Fragment key={o.id}>
              {o.group && <p className="rk-cap menu-row" style={{ "--i": Math.min(i, 5) } as React.CSSProperties}>{o.group}</p>}
              <Link href={o.href} scroll={false} role="menuitem" aria-current={o.id === value ? "true" : undefined} className={`menu-row ${o.id === value ? "is-on" : ""}`} style={{ "--i": Math.min(i, 5) } as React.CSSProperties} onClick={() => setOpen(false)}>
                <Mark id={o.id} star={o.star} />
                {o.label}
              </Link>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
