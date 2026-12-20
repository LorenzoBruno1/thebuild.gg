"use client";
import { useParams } from "next/navigation";
import { Header } from "@/components/Header";
import { RelayOut } from "@/components/Relay";
import { parseRiotId } from "@/lib/regions";

export default function Loading() {
  const { region, riotId } = useParams<{ region: string; riotId: string }>();
  const id = parseRiotId(decodeURIComponent(riotId));
  return (
    <>
      <Header riotId={id ? `${id.name}#${id.tag}` : undefined} region={region} />
      <RelayOut><div className="mx-auto max-w-[1240px] space-y-4 px-3 pt-5 sm:px-6"><div className="skel h-32 rounded-[22px]" /><div className="skel h-96 rounded-[22px]" /></div></RelayOut>
    </>
  );
}
