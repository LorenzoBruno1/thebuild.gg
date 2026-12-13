"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * The rank a page's numbers are read from: a button with the rank's mini crest, opening a small glass menu of every
 * rank (crest and name, the current one marked). Each entry is a link, so the page reloads its data for that rank.
 */
export function RankSelect({ value, options, label }: { value: string; options: { id: string; label: string; href: string }[]; label: string }) {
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/rank-mini/${value.toLowerCase()}.svg`} alt="" width={20} height={16} />
        <span>{cur?.label}</span>
        <svg aria-hidden viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 0.15s" }}><path d="m4 6 4 4 4-4" /></svg>
      </button>
      {open && (
        <div className="rk-menu" role="menu" aria-label={label}>
          {options.map((o) => (
            <Link key={o.id} href={o.href} scroll={false} role="menuitem" aria-current={o.id === value ? "true" : undefined} className={o.id === value ? "is-on" : ""} onClick={() => setOpen(false)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/rank-mini/${o.id.toLowerCase()}.svg`} alt="" width={20} height={16} />
              {o.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
