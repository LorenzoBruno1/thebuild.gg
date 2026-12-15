import Link from "next/link";
import { dayLabel } from "@/components/ChampionNav";
import { AUTHOR_NAME, AUTHOR_PATH } from "@/lib/seo";

/** « By Lorenzo Bruno · Updated <date> »: who stands behind the page and how fresh it is (E-E-A-T). `updated` is YYYY-MM-DD. */
export function Byline({ updated, source }: { updated?: string | null; source?: string }) {
  return (
    <p className="text-xs text-mute">
      By <Link href={AUTHOR_PATH} rel="author" className="text-ink hover:underline">{AUTHOR_NAME}</Link>
      {updated && <> · Updated <time dateTime={updated}>{dayLabel(updated.slice(0, 10))}</time></>}
      {source && <> · {source}</>}
    </p>
  );
}
