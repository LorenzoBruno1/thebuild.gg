import { ViewTransition, type ReactNode } from "react";

/*
 * The loading relay: when a block of the page arrives, the light that runs over its grey placeholder sweeps on once more,
 * left to right, and what lies behind it is the real block, with no cut. Put RelayOut around a Suspense fallback and
 * RelayIn around what it waits for; the sweep itself is in globals.css (::view-transition-*(.relay-*)).
 * default="none": nothing else (a navigation, router.refresh) makes them animate.
 */
export function RelayOut({ children }: { children: ReactNode }) {
  return <ViewTransition exit="relay-out" default="none">{children}</ViewTransition>;
}

export function RelayIn({ children }: { children: ReactNode }) {
  return <ViewTransition enter="relay-in" default="none">{children}</ViewTransition>;
}
