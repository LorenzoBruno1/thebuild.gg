import { Header } from "@/components/Header";
import { IntroSkeleton } from "@/components/Draft";

/**
 * The face-off slots wait for the champions. A server component: the header and the brand card are in the
 * reader's language (lib/lang reads the cookie, which a client component cannot), so the typed Riot ID is not echoed here.
 */
export default function Loading() {
  return (
    <>
      <Header />
      <IntroSkeleton />
    </>
  );
}
