const COVER_ALT: Readonly<Partial<Record<string, string>>> = {
  "lectura-edmonton-invierno": "Una persona con abrigo, bufanda y botas camina por una calle de Edmonton cubierta de nieve al amanecer.",
  "lectura-primer-empleo": "En su primer día de trabajo, una persona recibe la bienvenida de un compañero en la entrada de una oficina.",
  "lectura-transporte-ets": "Un autobús y un tren ligero pasan por una estación de Edmonton donde una persona espera bajo un refugio.",
  "lectura-rentar-depa": "Una persona recibe las llaves de un departamento luminoso y vacío.",
  "lectura-cultura-canadiense": "Varias personas esperan su turno en una panadería de barrio. Una sostiene la puerta para dejar pasar a otra.",
  "lectura-trabajo-remoto": "Una persona participa en una videollamada desde un escritorio en casa, junto a una libreta y una taza.",
  "lectura-ia-y-trabajo": "Una persona compara los resultados de una herramienta de IA con sus apuntes antes de usar la información.",
  "lectura-series-favoritas": "Una persona mira una serie de televisión desde el sofá con una libreta y un control remoto a mano.",
  "lectura-parques-nacionales": "Dos excursionistas contemplan un lago turquesa y las Montañas Rocosas desde un sendero rodeado de pinos.",
  "lectura-hockey": "Dos jugadores de hockey se disputan el disco en una pista al aire libre mientras unos vecinos observan.",
  "lectura-comida-canada": "En una comida comunitaria, varias personas comparten poutine, perogies y otros platillos caseros.",
  "lectura-voluntariado": "Varias personas colaboran para organizar alimentos en cajas en un centro comunitario.",
};

export function getReadingCover(id: string) {
  const alt = COVER_ALT[id];
  return alt ? { src: `/readings/${id}.webp`, alt } : undefined;
}
