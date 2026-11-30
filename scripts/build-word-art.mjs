// Imagen (emoji del sistema) para las palabras más usadas que se pueden dibujar: casa, perro, manzana, correr…
// Las abstractas (the, of, idea…) no llevan imagen: la tarjeta muestra un ejemplo de uso.
// Fuente de nombres: emojibase-data (MIT), solo en desarrollo. Salida: content/lists/word-art.json (se versiona).
// Uso: node scripts/build-word-art.mjs   (después de `npm run content`, que genera src/generated/catalog.json)
import { readFileSync, writeFileSync } from "node:fs";

const LIMIT = 5000;
const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8"))
  .filter((c) => c.status === "complete" && c.rank <= LIMIT * 1.6)
  .sort((a, b) => a.rank - b.rank)
  .slice(0, LIMIT);
const data = JSON.parse(readFileSync("node_modules/emojibase-data/en/data.json", "utf8"));

/** Correcciones a mano: la primera opción que daría el emparejamiento automático no siempre es la más clara. */
const OVERRIDE = {
  car: "🚗", house: "🏠", home: "🏠", money: "💵", water: "💧", food: "🍽️", family: "👪", friend: "🧑‍🤝‍🧑", school: "🏫", book: "📖", phone: "📱",
  computer: "💻", work: "💼", job: "💼", time: "⏰", clock: "🕐", day: "☀️", night: "🌙", week: "📅", month: "📅", year: "📅", date: "📅", calendar: "📅",
  man: "👨", woman: "👩", child: "🧒", kid: "🧒", baby: "👶", boy: "👦", girl: "👧", people: "👥", person: "🧑", mother: "👩‍👧", father: "👨‍👦", mom: "👩‍👧",
  dad: "👨‍👦", eat: "🍽️", drink: "🥤", sleep: "😴", run: "🏃", walk: "🚶", read: "📖", write: "✍️", love: "❤️", heart: "❤️", happy: "😊", sad: "😢",
  angry: "😠", tired: "😴", sick: "🤒", hot: "🥵", cold: "🥶", rain: "🌧️", snow: "❄️", sun: "☀️", moon: "🌙", star: "⭐", fire: "🔥", tree: "🌳",
  flower: "🌸", dog: "🐕", cat: "🐈", bird: "🐦", fish: "🐟", horse: "🐎", cow: "🐄", pig: "🐖", chicken: "🐔", egg: "🥚", bread: "🍞", milk: "🥛",
  coffee: "☕", tea: "🍵", beer: "🍺", wine: "🍷", apple: "🍎", door: "🚪", window: "🪟", bed: "🛏️", chair: "🪑", table: "🍽️", key: "🔑", bag: "👜",
  shoe: "👟", shirt: "👕", dress: "👗", hat: "🧢", glasses: "👓", city: "🏙️", town: "🏘️", street: "🛣️", road: "🛣️", bus: "🚌", train: "🚆",
  plane: "✈️", airport: "🛫", hospital: "🏥", doctor: "🧑‍⚕️", police: "👮", teacher: "🧑‍🏫", student: "🧑‍🎓", music: "🎵", song: "🎵", movie: "🎬",
  film: "🎬", game: "🎮", ball: "⚽", sport: "🏅", party: "🎉", gift: "🎁", birthday: "🎂", world: "🌍", country: "🗺️", map: "🗺️", sea: "🌊",
  mountain: "⛰️", river: "🏞️", beach: "🏖️", money_bag: "💰", buy: "🛒", shop: "🏬", store: "🏬", market: "🛒", bank: "🏦", hand: "✋", eye: "👁️",
  ear: "👂", mouth: "👄", head: "🗣️", face: "🙂", foot: "🦶", leg: "🦵", arm: "💪", tooth: "🦷", hair: "💇", body: "🧍", idea: "💡", light: "💡",
  question: "❓", answer: "💬", talk: "🗣️", say: "💬", speak: "🗣️", call: "📞", letter: "✉️", email: "📧", message: "💬", picture: "🖼️",
  photo: "📷", camera: "📷", television: "📺", tv: "📺", news: "📰", newspaper: "📰", paper: "📄", pen: "🖊️", pencil: "✏️", office: "🏢",
  building: "🏢", church: "⛪", king: "🤴", queen: "👸", baby_bottle: "🍼", cook: "🧑‍🍳", kitchen: "🍳", bathroom: "🛁", garden: "🌻",
  winter: "❄️", summer: "☀️", spring: "🌷", fall: "🍂", autumn: "🍂", weather: "⛅", wind: "💨", cloud: "☁️", sky: "🌤️", ice: "🧊", gold: "🥇",
  win: "🏆", lose: "😞", laugh: "😂", cry: "😢", smile: "😊", kiss: "💋", sing: "🎤", dance: "💃", swim: "🏊", drive: "🚗", fly: "✈️",
  travel: "🧳", trip: "🧳", vacation: "🏖️", hotel: "🏨", restaurant: "🍽️", pizza: "🍕", cake: "🍰", chocolate: "🍫", sugar: "🍬", salt: "🧂",
  rice: "🍚", meat: "🥩", fruit: "🍎", vegetable: "🥕", potato: "🥔", tomato: "🍅", cheese: "🧀", soup: "🍲", sandwich: "🥪", knife: "🔪",
  medicine: "💊", pill: "💊", money_with_wings: "💸", pay: "💳", card: "💳", price: "🏷️", cheap: "🏷️", expensive: "💰", rich: "💰", poor: "🪙",
  number: "🔢", one: "1️⃣", two: "2️⃣", three: "3️⃣", four: "4️⃣", five: "5️⃣", six: "6️⃣", seven: "7️⃣", eight: "8️⃣", nine: "9️⃣", ten: "🔟",
  hundred: "💯", cap: "🧢", nut: "🥜", sweet: "🍬", health: "🩺", black: "⬛", white: "⬜", red: "🟥", blue: "🟦", green: "🟩", yellow: "🟨", orange: "🟧", purple: "🟪", brown: "🟫", pink: "🩷", gray: "🩶", up: "⬆️", down: "⬇️", left: "⬅️", stop: "🛑", danger: "⚠️", warning: "⚠️", lock: "🔒", box: "📦", toy: "🧸", tool: "🔧",
  battery: "🔋", internet: "🌐", website: "🌐", trash: "🗑️", garbage: "🗑️", clean: "🧹", wash: "🧼", soap: "🧼", towel: "🧺", sleepy: "😴",
};
/** Palabras que no se dibujan aunque el emparejamiento automático encuentre algo (ambiguas o engañosas). */
const BLOCK = new Set(["like", "right", "will", "can", "may", "well", "just", "still", "last", "point", "mean", "kind", "case", "part", "place", "thing", "way", "lot", "end", "back", "free", "fine", "spot", "check", "mark", "bit", "sign", "line", "turn", "change", "matter", "close", "open", "set", "level", "type", "power", "form", "order", "rest", "sort", "pass", "deal", "fair", "even", "note", "present", "second", "minute", "watch", "face", "top", "bottom", "side", "store", "light", "match", "bar", "club", "bear", "fan", "trip", "space", "mine", "kid", "fit", "date", "tie", "bow", "rock", "crown", "plant", "bat", "seal", "duck", "fine", "cool", "joint", "drug", "gun", "knife", "bomb", "gay", "sex", "male", "female", "punk", "vice", "boss", "real", "single", "public", "amount", "staff", "culture", "nature", "aid", "debate", "climate", "zero", "assistance", "spin", "viewer", "cartoon", "equality", "dash", "vertical", "whistle", "brass", "chin", "puppy", "workout", "palace", "heat", "trade", "control", "square", "strike", "flat", "iron", "branch", "root", "flash", "nail", "pride", "uniform", "fancy", "worship", "smoking", "confusion", "silence", "mystery", "shadow", "protection", "speech", "exchange", "agreement", "truth", "rescue", "jet", "black", "red", "brown", "purple", "white", "green", "blue", "yellow", "orange", "pink", "gray", "grey", "pistol", "pile", "beating", "raising", "tropical", "shallow", "clutch", "decoration", "ceremony", "roller", "ram", "mount", "position", "done", "small", "heavy", "room", "lady", "tear", "polish", "cross", "musical", "walking", "post", "off", "pick", "cover", "board", "track", "index", "thirty", "sake", "receiver", "gesture", "bubble", "wheel", "joy"]);
const blocked = (w) => BLOCK.has(w) && !(w in OVERRIDE);

// Índice: etiqueta exacta y etiquetas (tags) de cada emoji, sin tonos de piel ni componentes.
const byLabel = new Map();
const byTag = new Map();
for (const e of data) {
  if (e.group === 2 && /skin tone/.test(e.label)) continue; // componentes y tonos
  if (e.skins === undefined && /skin tone/.test(e.label)) continue;
  if ((e.version ?? 0) > 13.1) continue; // emojis muy nuevos: algunos teléfonos aún no los muestran
  const label = e.label.toLowerCase();
  if (!byLabel.has(label)) byLabel.set(label, e.emoji);
  for (const t of e.tags ?? []) {
    const k = t.toLowerCase();
    // Se prefiere el emoji cuya etiqueta contiene la palabra y es más corta (🍎 «red apple» antes que algo que solo la lleva en tags).
    // Solo cuenta como fuerte si la palabra es el núcleo del nombre (su última palabra): «apple» en «red apple» sí,
    // «lady» en «lady beetle» o «small» en «small airplane» no.
    const words = label.split(/[\s-]+/);
    const score = (words.at(-1) === k ? 0 : 10) + words.length;
    const prev = byTag.get(k);
    if (!prev || score < prev.score) byTag.set(k, { emoji: e.emoji, score });
  }
}

const art = {};
let manual = 0;
let auto = 0;
for (const c of catalog) {
  const w = c.term.toLowerCase().trim();
  if (OVERRIDE[w]) {
    art[c.id] = OVERRIDE[w];
    manual++;
    continue;
  }
  if (blocked(w) || !/^[a-z]+$/.test(w) || w.length < 3) continue;
  if (!["noun", "verb", "adj", "num", "interj"].includes(c.pos)) continue;
  const exact = byLabel.get(w);
  const tag = byTag.get(w);
  // Verbos y adjetivos solo con coincidencia fuerte (etiqueta exacta o la palabra dentro de la etiqueta).
  const pick = exact ?? (tag && tag.score < 10 ? tag.emoji : undefined);
  if (pick) {
    art[c.id] = pick;
    auto++;
  }
}
// También bajo el id con el que se estudia (las duplicadas se estudian con su ítem curado), para la sesión y la ficha.
for (const c of catalog) if (c.dupOf && art[c.id] && !art[c.dupOf]) art[c.dupOf] = art[c.id];
writeFileSync("content/lists/word-art.json", JSON.stringify(art, null, 0) + "\n");
console.log(`word-art: ${Object.keys(art).length} de ${catalog.length} palabras con imagen (${manual} a mano, ${auto} automáticas)`);
