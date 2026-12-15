import { JsonLd, faqLd, type QA } from "@/lib/seo";

/** The page's questions, shown and marked up from one array. Plain markup: the design layer goes on top. */
export function Faq({ title, items }: { title: string; items: QA[] }) {
  const faq = items.filter((f) => f.q && f.a);
  if (!faq.length) return null;
  return (
    <section id="faq" className="max-w-3xl space-y-4">
      <JsonLd data={faqLd(faq)} />
      <h2 className="font-cond text-xl font-bold uppercase tracking-[0.04em]">{title}</h2>
      {faq.map((f) => (
        <div key={f.q}>
          <h3 className="font-semibold text-ink">{f.q}</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-mute">{f.a}</p>
        </div>
      ))}
    </section>
  );
}
