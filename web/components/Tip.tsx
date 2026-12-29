import type { ReactNode } from "react";

/**
 * Hover / focus card around an icon. CSS only: works with mouse, keyboard (Tab) and touch.
 * Below xl it is a sheet pinned to the bottom of the screen (above the tab bar), so it can never run off the side.
 * On a touch screen a tap gives it the focus, which opens it; a tap elsewhere closes it.
 * `end`: on wide screens open toward the left (for icons in the right-hand column).
 */
export function Tip({ title, aside, children, card, end }: { title: string; aside?: ReactNode; children: ReactNode; card?: ReactNode; end?: boolean }) {
  return (
    <span tabIndex={0} className="tipx group/tip relative inline-flex shrink-0">
      {children}
      <span role="tooltip" className={`pointer-events-none invisible fixed inset-x-3 bottom-[calc(var(--tabbar-h)+12px)] z-50 block rounded-2xl bg-panel/95 backdrop-blur-xl xl:absolute xl:inset-auto xl:top-full xl:mt-2 xl:w-72 ${end ? "xl:right-0" : "xl:left-0"} p-3 text-left font-sans text-sm font-normal normal-case leading-snug tracking-normal text-ink opacity-0 shadow-[0_12px_32px_rgb(0_0_0/0.6)] ring-1 ring-white/15 transition-opacity duration-100 group-hover/tip:visible group-hover/tip:opacity-100 group-focus/tip:visible group-focus/tip:opacity-100`}>
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-base font-bold">{title}</span>
          {aside && <span className="whitespace-nowrap font-semibold text-accent">{aside}</span>}
        </span>
        {card}
      </span>
    </span>
  );
}
