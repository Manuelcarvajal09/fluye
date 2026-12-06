import { requireProfile, settingsOf } from "@/lib/user";
import { MUSIC } from "@/lib/content";
import { MusicPractice } from "@/components/MusicPractice";
import { SectionHeader } from "@/components/ux/SectionHeader";

export const metadata = { title: "Música" };

export default async function MusicPage() {
  const profile = await requireProfile();
  const s = settingsOf(profile);
  const explicit = s.explicit === true;
  const list = MUSIC.filter((m) => explicit || !m.explicit);
  return (
    <MusicPractice
      exercises={list}
      hiddenExplicit={MUSIC.length - list.length}
      initialFragments={s.fragments ?? []}
      initialDone={s.musicDone ?? []}
      header={
        <SectionHeader art="musica" title="Música">
          <p className="max-w-prose text-muted">Reducciones como gonna o lemme, frases que se enlazan rápido, metáforas, juegos de palabras y sarcasmo. Todas las líneas son originales para practicar; no son letras de ningún artista.</p>
        </SectionHeader>
      }
    />
  );
}
