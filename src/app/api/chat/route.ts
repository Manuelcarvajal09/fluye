import { z } from "zod";
import { apiProfile, settingsOf } from "@/lib/user";
import { aiEnabled } from "@/lib/ai";
import { lookOf } from "@/lib/look";
import { petOf } from "@/lib/wardrobe";
import { CHAT_TOPICS, ChatMsgSchema, petReply, type ChatTopic } from "@/lib/pet-chat";

/** Charla con la mascota: recibe el tema y los últimos mensajes, devuelve la respuesta de la mascota y la cuota. */
const Body = z.object({
  topic: z.enum(Object.keys(CHAT_TOPICS) as [ChatTopic, ...ChatTopic[]]),
  history: z.array(ChatMsgSchema).max(40),
});

export async function POST(req: Request) {
  const profile = await apiProfile();
  if (!profile) return Response.json({ error: "no autorizado" }, { status: 401 });
  if (!aiEnabled()) return Response.json({ error: "La charla no está disponible ahora." }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "datos inválidos" }, { status: 400 });
  const { topic, history } = parsed.data;
  // El último mensaje tiene que ser tuyo (o ninguno, para el saludo).
  if (history.length && history[history.length - 1].role !== "user") return Response.json({ error: "datos inválidos" }, { status: 400 });
  const look = lookOf(settingsOf(profile).look);
  const animal = (petOf(look.species)?.label ?? "Zorro").toLowerCase();
  const { result, quota } = await petReply({ userId: profile.userId, level: profile.level, name: look.name, animal: ANIMAL_EN[animal] ?? "fox", topic, history });
  if (!result.ok) {
    const error = result.reason === "quota" ? `Ya usaste tus ${quota.limit} mensajes con IA de hoy. Mañana ${look.name} te espera.` : `${look.name} no pudo responder. Inténtalo en un momento.`;
    return Response.json({ error, quota }, { status: result.reason === "quota" ? 429 : 502 });
  }
  return Response.json({ reply: result.data, quota });
}

const ANIMAL_EN: Record<string, string> = {
  zorro: "fox",
  gato: "cat",
  perro: "dog",
  castor: "beaver",
  oso: "bear",
  panda: "panda",
  búho: "owl",
  conejo: "rabbit",
  nutria: "otter",
  ciervo: "deer",
  "panda rojo": "red panda",
  ajolote: "axolotl",
  tlacuache: "opossum",
  mapache: "raccoon",
  dragón: "dragon",
  unicornio: "unicorn",
};
