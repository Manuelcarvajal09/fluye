import { requireProfile } from "@/lib/user";
import { aiEnabled, aiQuota } from "@/lib/ai";
import { CHAT_TOPICS } from "@/lib/pet-chat";
import { PetChat } from "@/components/chat/PetChat";

export const metadata = { title: "Charla con tu mascota" };

/** Charla con tu mascota: conversación libre en inglés, a tu nivel, con correcciones suaves. */
export default async function ChatPage() {
  const profile = await requireProfile();
  const topics = Object.entries(CHAT_TOPICS).map(([id, t]) => ({ id, label: t.label }));
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <h1 className="font-display text-2xl font-black">Charla con tu mascota</h1>
      {aiEnabled() ? (
        <PetChat topics={topics} quota={await aiQuota(profile.userId)} />
      ) : (
        <p className="module-quiet p-5 text-muted">La charla no está disponible ahora. Vuelve más tarde.</p>
      )}
    </div>
  );
}
