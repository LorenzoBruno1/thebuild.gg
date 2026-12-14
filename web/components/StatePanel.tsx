import type { ReactNode } from "react";

/** Full-width message for empty and error states: what happened, then how to recover. */
export function StatePanel({ title, children, tone = "neutral", mascot }: { title: string; children: ReactNode; tone?: "neutral" | "error"; /** A picture shown above the title (the mascot). */ mascot?: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
      {mascot && <div style={{ marginBottom: 22 }}>{mascot}</div>}
      <div className={`h-1.5 w-16 rounded-full ${tone === "error" ? "bg-enemy shadow-[0_0_18px_var(--color-enemy)]" : "btn-grad"}`} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      <div className="mt-4 space-y-5 text-[17px] text-mute">{children}</div>
    </div>
  );
}

export function ButtonLink({ href, children, primary }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <a href={href} className={`inline-flex h-11 items-center rounded-full px-6 text-base font-bold ${primary ? "btn-grad" : "bg-white/5 text-ink ring-1 ring-white/10 hover:bg-white/10"}`}>
      {children}
    </a>
  );
}
