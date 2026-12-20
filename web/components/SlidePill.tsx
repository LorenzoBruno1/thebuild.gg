"use client";
import { useLayoutEffect, useRef } from "react";

/** Where each named row's marker last stood, so a row drawn again on the next page starts from where the click left it. */
const last = new Map<string, { l: number; r: number }>();

const ACTIVE = '[aria-current]:not([aria-current="false"]), [aria-pressed="true"], [aria-selected="true"]';
const FRONT = 200, BACK = 340; // ms: the leading edge goes first, the trailing edge catches up

/**
 * The sliding tab marker: put it as the last child of a row of tabs (links or buttons). It draws the active tab's
 * underline ("line") or background ("fill") itself and moves it to the tab clicked, the front edge first and the back
 * edge after, so it stretches on the way and lands at the tab's size. It moves on the click, before a link's page
 * arrives. Without JavaScript the row keeps its own active style: the row gets `has-pill` only once this is mounted.
 */
export function SlidePill({ kind, memo }: { kind: "line" | "fill"; memo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current, row = pill?.parentElement;
    if (!pill || !row) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let at: { l: number; r: number } | null = null;
    let wait = 0;

    const tabs = () => Array.from(row.querySelectorAll<HTMLElement>("a, button")).filter((x) => x !== pill);
    const place = (el: HTMLElement | null | undefined, animate: boolean) => {
      if (!el) { pill.style.opacity = "0"; return; }
      // Measured from the boxes, not offsetLeft: that one is rounded to a whole pixel and left the marker 1px off.
      const rb = row.getBoundingClientRect(), eb = el.getBoundingClientRect();
      const l = eb.left - rb.left - row.clientLeft + row.scrollLeft, top = eb.top - rb.top - row.clientTop + row.scrollTop;
      const r = row.clientWidth - l - eb.width;
      if (kind === "line") { pill.style.top = `${top + eb.height - 2}px`; pill.style.height = "2px"; }
      else { pill.style.top = `${top}px`; pill.style.height = `${eb.height}px`; }
      pill.style.opacity = "1";
      // Already there or on its way there: leave the running slide alone (changing `transition` would cut it short).
      if (at && at.l === l && at.r === r) return;
      if (animate && at && !still) {
        const right = l > at.l; // moving right: the right edge leads
        pill.style.transition = `left ${right ? BACK : FRONT}ms var(--ease-out), right ${right ? FRONT : BACK}ms var(--ease-out)`;
      } else pill.style.transition = "none";
      pill.style.left = `${l}px`;
      pill.style.right = `${r}px`;
      at = { l, r };
      if (memo) last.set(memo, at);
    };
    const current = () => tabs().find((x) => x.matches(ACTIVE));

    // First draw: slide from where the previous page's row left it, if there was one, else straight in place.
    const from = memo ? last.get(memo) : undefined;
    if (from) {
      pill.style.transition = "none";
      pill.style.left = `${from.l}px`;
      pill.style.right = `${from.r}px`;
      at = from;
      void pill.offsetWidth; // commit the start before the slide
      place(current(), true);
    } else place(current(), false);
    row.classList.add("has-pill");

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const el = (e.target as Element).closest<HTMLElement>("a, button");
      if (!el || el === pill || !row.contains(el) || el.matches(":disabled")) return;
      place(el, true);
      // A link whose page never comes (offline, cancelled): back to the tab that is really active.
      clearTimeout(wait);
      wait = window.setTimeout(() => place(current(), true), 4000);
    };
    const seen = new MutationObserver(() => { clearTimeout(wait); place(current(), true); });
    seen.observe(row, { subtree: true, attributes: true, attributeFilter: ["aria-current", "aria-pressed", "aria-selected"] });
    let width = row.clientWidth; // only a real resize redraws it, not the observer's first call
    const sized = new ResizeObserver(() => { if (row.clientWidth === width) return; width = row.clientWidth; at = null; place(current(), false); });
    sized.observe(row);
    row.addEventListener("click", onClick);
    return () => { seen.disconnect(); sized.disconnect(); row.removeEventListener("click", onClick); clearTimeout(wait); row.classList.remove("has-pill"); };
  }, [kind, memo]);

  return <span ref={ref} aria-hidden className={`slide-pill is-${kind}`} />;
}
