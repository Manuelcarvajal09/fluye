import Image from "next/image";
import { LEAGUES } from "@/lib/league-rules";

export function LeagueBadge({ tier, size }: { tier: number; size: number }) {
  const badge = LEAGUES[tier]?.toLowerCase();
  if (!badge) return null;
  return <Image src={`/ligas/liga-${badge}.webp`} alt="" width={size} height={size} unoptimized className="shrink-0" />;
}
