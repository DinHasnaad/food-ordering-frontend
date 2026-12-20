// cuisineEmoji.ts
// One emoji for each cuisine, used until restaurants upload photos.
// Shared by the restaurant tiles AND the cuisine buttons on the Home page,
// so a new cuisine only needs adding here once.

export const CUISINE_EMOJI: Record<string, string> = {
  Wraps: "🌯",
  "Crisps and snacks": "🥔",
  Toasties: "🥪",
  Noodles: "🍜",
  Drinks: "🧃",
  Smoothies: "🍓",
  Grill: "🍢",
  "Street food": "🥙",
  Desserts: "🧇",
  Bagels: "🥯",
  Pizza: "🍕",
  // NEW: cuisines of the 20 extra restaurants (backend data migration "add 20 more restaurants")
  Turkish: "🫓",
  Japanese: "🍣",
  Caribbean: "🌶️",
  Mexican: "🌮",
  Korean: "🌭",
  Chinese: "🥡",
  Portuguese: "🥧",
  Polish: "🥟",
  Greek: "🫒",
  Vietnamese: "🥖",
  Lebanese: "🧆",
  American: "🍔",
  French: "🥞",
  Thai: "🥢",
  Nigerian: "🍛",
  Brazilian: "🥥",
  Spanish: "🥘",
  Moroccan: "🫖",
  "Bubble tea": "🧋",
  British: "🐟",
};

// The emoji for a cuisine, or ⚡ for a cuisine that isn't in the list yet
export function cuisineEmoji(cuisine: string): string {
  return CUISINE_EMOJI[cuisine] ?? "⚡";
}
