"use client";
import { useRef, useState } from "react";
import { Mascot } from "./Mascot";

/**
 * Mock-up J: the mascot sits behind the search and holds on to its top edge. It watches the pointer; once the search
 * has focus it stands up, smiles and looks down at what is being typed, following the text from left to right, with a
 * small hop on every key. Three items circle above its head.
 */
export function MascotSearch({ items, children }: { items: number[]; children: React.ReactNode }) {
  const [focus, setFocus] = useState(false);
  const [len, setLen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const hop = () => { const el = box.current; if (!el) return; el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); };
  return (
    <div ref={box} className={`mj-seat${focus ? " is-focus" : ""}`}
      onFocus={(e) => { if (e.target instanceof HTMLInputElement) setFocus(true); }}
      onBlur={() => setFocus(false)}
      onInput={(e) => { if (e.target instanceof HTMLInputElement) { setLen(e.target.value.length); hop(); } }}>
      <div className="mj-body" aria-hidden>
        <div className="mj-juggle">
          {items.map((id, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <span key={id} className="mj-ball orb" style={{ "--k": k } as React.CSSProperties}><img src={`/items-hd/${id}.webp`} alt="" width={52} height={52} /></span>
          ))}
        </div>
        <Mascot mood={focus ? "happy" : "calm"} gaze={focus ? { x: Math.min(0.8, -0.8 + len * 0.09), y: 1 } : null} />
      </div>
      <div className="mj-bar">
        {children}
        <span className="mj-hand mj-hand-l" aria-hidden /><span className="mj-hand mj-hand-r" aria-hidden />
      </div>
    </div>
  );
}
