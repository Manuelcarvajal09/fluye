/** Voces de Kokoro para tu mascota (las mismas del motor de voz de Fluye, generadas al momento vía OpenRouter). */
export const PET_VOICES = [
  { id: "af_bella", label: "Bella", desc: "Mujer · alegre" },
  { id: "af_heart", label: "Heart", desc: "Mujer · cálida (la voz de la app)" },
  { id: "am_puck", label: "Puck", desc: "Hombre · juguetón" },
  { id: "am_michael", label: "Michael", desc: "Hombre · tranquilo" },
] as const;
export type PetVoice = (typeof PET_VOICES)[number]["id"];
export const DEFAULT_PET_VOICE: PetVoice = "af_bella";
/** Turnos de voz al día por persona (aparte de los usos de IA). Cada frase cuesta ~0.00015 USD. */
export const PET_VOICE_DAILY = 150;
