"use client";

/** Pointer position over the element as --sx/--sy, and data-live while the pointer is in. */
const track = {
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--sx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--sy", `${e.clientY - r.top}px`);
    e.currentTarget.dataset.live = "";
  },
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => { delete e.currentTarget.dataset.live; },
};

export type SpFace = { id: string; name: string; art: string };

/** The stage: both champions in the dark, a small light breathing on each face, the beam following the pointer. */
export function Stage({ me, foe, role, wr, verdict, tone, games }: { me: SpFace; foe: SpFace; role: string; wr: string; verdict: string; tone: string; games: string }) {
  return (
    <div className="sp" {...track}>
      <div className="sp-layer sp-dim"><img src={me.art} alt="" className="is-me" /><img src={foe.art} alt="" className="is-foe" /></div>
      <div className="sp-layer sp-lit"><img src={me.art} alt="" className="is-me" /><img src={foe.art} alt="" className="is-foe" /></div>
      <div className="sp-haze" />
      <span className="sp-dot is-me" /><span className="sp-dot is-foe" /><span className="sp-cursor" />
      <p className="sp-hint">Passe la souris pour éclairer</p>
      <div className="sp-text">
        <div><p className="sp-role text-ally">Toi · {role}</p><a href={`/build/${me.id}`} className="sp-name">{me.name}</a></div>
        <div className="sp-mid">
          <p className={`sp-wr ${tone}`}>{wr}</p>
          <p className={`sp-verdict ${tone}`}>{verdict}</p>
          <p className="sp-sub">{games}</p>
        </div>
        <div className="text-right"><p className="sp-role text-enemy">Adversaire</p><a href={`/build/${foe.id}`} className="sp-name is-foe">{foe.name}</a></div>
      </div>
    </div>
  );
}

/** A dark card lit from inside, around the pointer. */
export function LitCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`spc ${className}`} {...track}>{children}</section>;
}
