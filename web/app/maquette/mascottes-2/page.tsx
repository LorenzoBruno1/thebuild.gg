import type { Metadata } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = { title: "Mascottes, deuxième série", robots: { index: false } };

/** Second round of mascot ideas, as generated pictures (small: 200 px sources), to pick one before it is redrawn in code. */
const IDEAS = [
  { file: "boule-maillet", name: "1. La boule au maillet", what: "Une petite boule de laine crème, deux yeux perles, une langue rose, deux bourgeons verts sur la tête.", mark: "Elle serre un maillet en bois presque aussi grand qu'elle : c'est elle qui construit." },
  { file: "goutte-bulle", name: "2. La goutte dans sa bulle", what: "Une goutte de gelée vert menthe, translucide, avec une mèche en spirale.", mark: "Elle vit dans une bulle de verre, comme les bulles d'objets de l'accueil, et tient une étoile dorée." },
  { file: "gland-batisseur", name: "3. Le gland bâtisseur", what: "Un petit bonhomme en feutrine caramel, les yeux fermés en sourire.", mark: "Un chapeau de gland en guise de casque, une écharpe verte tricotée et un crayon derrière l'oreille." },
];

export default function Mascottes2() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[1240px] px-3 pb-20 pt-8 sm:px-6">
        <h1 className="font-cond text-3xl font-bold uppercase tracking-[0.02em]">Mascottes, deuxième série</h1>
        <p className="mt-1 text-sm text-mute">Trois pistes très différentes. Les images sont petites : ce sont des esquisses pour choisir, celle qui est retenue sera redessinée en code.</p>
        <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 40, marginTop: 40, maxWidth: 1080 }}>
          {IDEAS.map((m) => (
            <li key={m.file}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/maquette/mascottes/${m.file}.png`} alt={m.name} width={400} height={400} className="aspect-square w-full rounded-3xl" />
              <h2 className="mt-5 text-xl font-bold">{m.name}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/90">{m.what}</p>
              <p className="mt-2 text-sm leading-relaxed text-mute">{m.mark}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
