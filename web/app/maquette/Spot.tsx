"use client";

/** Wraps a glass surface and tells it where the pointer is (--mx, --my, in px), so a soft light can follow it. */
export function Spot({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`mq-spot ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}>
      {children}
    </div>
  );
}
