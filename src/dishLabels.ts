// dishLabels.ts
// Small helpers shared by every place that shows a dish
// (the Menu page's DishCard and the Home page's "Ready fast near you" row).

// A placeholder emoji for each section, used when a dish has no photo yet
// (photos come later, when owners upload them to S3).
const PLACEHOLDER: Record<string, string> = {
  Starters: "🍟",
  Mains: "🌯",
  Desserts: "🍪",
  Drinks: "🥤",
};

// The emoji for a section, or ⚡ for a section that isn't in the list
export function dishEmoji(section: string): string {
  return PLACEHOLDER[section] ?? "⚡";
}

// The prep time text: 0 minutes means it's ready to grab (crisps, cans)
export function prepLabel(prepMinutes: number): string {
  return prepMinutes === 0 ? "Ready now" : `${prepMinutes} min`;
}
