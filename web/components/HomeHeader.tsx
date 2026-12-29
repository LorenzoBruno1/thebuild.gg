"use client";
import { useEffect, useState } from "react";
import { Logo } from "./Header";
import { SearchForm } from "./SearchForm";

/**
 * The home page's top bar. It stays at the top while scrolling; once the big search of the hero has scrolled out of
 * view, a compact search slides into the bar (and the bar gets its background), so searching is always one click away.
 */
export function HomeHeader({ children }: { children: React.ReactNode }) {
  const [docked, setDocked] = useState(false);
  useEffect(() => {
    const hero = document.querySelector(".hero-search");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <header data-docked={docked} className={`home-head group sticky top-0 z-50 border-b transition-[background-color,border-color] duration-200 ease-(--ease-out) ${docked ? "border-line bg-deep/85 backdrop-blur-xl" : "border-transparent"}`}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-3 sm:gap-5 sm:px-6">
        <Logo />
        <div inert={!docked} aria-hidden={!docked}
          className={`min-w-0 flex-1 transition-[opacity,transform] duration-200 ease-(--ease-out) lg:mx-auto lg:max-w-[30rem] ${docked ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"}`}>
          {/* No shared morph name: the hero search keeps it (two at once is not allowed). */}
          <SearchForm variant="compact" morph={false} fold />
        </div>
        {children}
      </div>
    </header>
  );
}
