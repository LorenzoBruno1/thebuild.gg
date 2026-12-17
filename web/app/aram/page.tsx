import { permanentRedirect } from "next/navigation";

/** The ARAM tier list moved under the tier list, next to Ranked and Arena. Old links land there. */
export default function AramMoved() {
  permanentRedirect("/tier-list/aram");
}
