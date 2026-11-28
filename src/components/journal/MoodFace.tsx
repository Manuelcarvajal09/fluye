import Image from "next/image";
import { MOODS } from "@/lib/journal-prompts";

export function MoodFace({ mood, size }: { mood: number; size: number }) {
  if (!MOODS.some(({ id }) => id === mood)) return null;
  return <Image src={`/diario/animo-${mood}.webp`} alt="" width={size} height={size} unoptimized />;
}
