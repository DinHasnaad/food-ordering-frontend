// dishLabels.ts
// Small helpers shared by every place that shows a dish
// (the Menu page's DishCard and the Home page's "Ready fast near you" row).

// A placeholder emoji for each section, used when no word in the dish name matches
// (photos come later, when owners upload them to S3).
const SECTION_EMOJI: Record<string, string> = {
  Starters: "🍟",
  Mains: "🌯",
  Desserts: "🍪",
  Drinks: "🥤",
};

// NEW (menu polish, screenshot 02): an emoji that fits the dish, picked from a word in
// its name, e.g. "Falafel & Hummus Wrap" -> 🧆. The list is checked from the TOP, and
// the first word found wins, so the more exact words come first
// ("hot chocolate" before "chocolate", "pizza" before "chicken").
const NAME_EMOJI: [string, string][] = [
  ["falafel", "🧆"],
  ["halloumi", "🧀"],
  ["peri peri", "🌶️"],
  ["pizza", "🍕"],
  ["margherita", "🍕"],
  ["nachos", "🌮"],
  ["taco", "🌮"],
  ["burrito", "🌯"],
  ["wrap", "🌯"], // before "chicken": a chicken wrap is a wrap
  ["chip butty", "🥪"],
  ["toastie", "🥪"],
  ["bagel", "🥯"],
  ["noodle", "🍜"],
  ["pad thai", "🍜"],
  ["maki", "🍣"],
  ["fried rice", "🍚"],
  ["jollof", "🍚"],
  ["sticky rice", "🥭"],
  ["bao", "🥟"],
  ["pierogi", "🥟"],
  ["har gow", "🥟"],
  ["samosa", "🥟"],
  ["patty", "🥟"],
  ["spring roll", "🥟"],
  ["summer roll", "🥟"],
  ["kebab", "🍢"],
  ["skewer", "🍢"],
  ["souvlaki", "🍢"],
  ["tteokbokki", "🍢"],
  ["hot dog", "🌭"],
  ["corn dog", "🌭"],
  ["sausage", "🌭"],
  ["kielbasa", "🌭"],
  ["chorizo", "🌭"],
  ["burger", "🍔"],
  ["slider", "🍔"],
  ["banh mi", "🥖"],
  ["garlic bread", "🥖"],
  ["roll", "🥖"],
  ["cod", "🐟"],
  ["prawn", "🦐"],
  ["crisps", "🥔"],
  ["chips", "🍟"],
  ["fries", "🍟"],
  ["bravas", "🍟"],
  ["soup", "🍲"],
  ["salad", "🥗"],
  ["edamame", "🫛"],
  ["peas", "🫛"],
  ["plantain", "🍌"],
  ["hummus", "🫓"],
  ["pitta", "🫓"],
  ["lahmacun", "🫓"],
  ["manakish", "🫓"],
  ["msemen", "🫓"],
  ["puri", "🫓"],
  ["mac & cheese", "🧀"],
  ["queijo", "🧀"],
  ["tortilla", "🍳"],
  ["galette", "🥞"],
  ["crêpe", "🥞"],
  ["chicken", "🍗"],
  ["coxinha", "🍗"],
  ["hot chocolate", "☕"],
  ["cookie", "🍪"],
  ["waffle", "🧇"],
  ["chocolate", "🍫"],
  ["brigadeiro", "🍫"],
  ["kulfi", "🍨"],
  ["mochi", "🍡"],
  ["churros", "🍩"],
  ["doughnut", "🍩"],
  ["puff puff", "🍩"],
  ["loukoumades", "🍩"],
  ["croissant", "🥐"],
  ["baklava", "🥧"],
  ["nata", "🥧"],
  ["pudding", "🍮"],
  ["fruit pot", "🍓"],
  ["açaí", "🍓"],
  ["date", "🌰"],
  ["water", "💧"],
  ["cola", "🥤"],
  ["coffee", "☕"],
  ["latte", "☕"],
  ["galão", "☕"],
  ["frappé", "☕"],
  ["bubble tea", "🧋"],
  ["tea", "🍵"],
  ["lassi", "🥭"],
  ["smoothie", "🍓"],
  ["milkshake", "🥤"],
  ["lemonade", "🍋"],
];

// The emoji for a dish: a word in its name first, otherwise its section, otherwise ⚡
// CHANGED (#46): the emoji the owner PICKED comes first. Old dishes have none (null),
// so they keep the guess from the name.
export function dishEmoji(
  name: string,
  section: string,
  chosen: string | null = null, // "= null" = optional, so older calls still work
): string {
  if (chosen) return chosen;
  const lower = name.toLowerCase();
  // find = the first [word, emoji] pair whose word is inside the name
  const match = NAME_EMOJI.find(([word]) => lower.includes(word));
  return match ? match[1] : (SECTION_EMOJI[section] ?? "⚡");
}

// NEW (menu polish): a soft background colour behind each emoji, so the cards are not
// all the same pink (screenshot 02). The dish id picks one of 6 colours, so a dish
// always gets the same colour.
const PHOTO_COLOURS = [
  "photo-pink",
  "photo-green",
  "photo-yellow",
  "photo-orange",
  "photo-blue",
  "photo-teal",
];

export function photoColour(dishId: number): string {
  return PHOTO_COLOURS[dishId % PHOTO_COLOURS.length]; // % = the remainder, 0 to 5
}

// The prep time text: 0 minutes means it's ready to grab (crisps, cans)
export function prepLabel(prepMinutes: number): string {
  return prepMinutes === 0 ? "Ready now" : `${prepMinutes} min`;
}

// NEW (menu polish): the short allergen name a customer knows,
// e.g. "cereals containing gluten" -> "gluten". Every other name stays as it is.
export function allergenLabel(name: string): string {
  return name === "cereals containing gluten" ? "gluten" : name;
}
