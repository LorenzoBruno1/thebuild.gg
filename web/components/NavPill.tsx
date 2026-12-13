"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A menu link drawn as a pill: a rounded light background on hover, a stronger one on the current page. */
export function NavPill({ href, className = "", children }: { href: string; className?: string; children: React.ReactNode }) {
  const path = usePathname();
  const on = !href.startsWith("#") && href !== "/" && (path === href || path.startsWith(`${href}/`));
  return <Link href={href} aria-current={on ? "page" : undefined} className={`nav-pill ${on ? "is-on" : ""} ${className}`}>{children}</Link>;
}
