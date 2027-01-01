// LabelIcons.tsx (tile labels)
// Small round icons on each restaurant tile that show what kind of food it has:
// ☪ halal, NH non-halal, 🌱 vegetarian, VG vegan, 🐟 fish or seafood.
// The backend works them out from the restaurant's dishes (Rules 27-28), so this file
// only draws them. LabelKey is the one-line key above the tiles that explains the icons.

import "./LabelIcons.css";

// What each label looks like: the icon text and the words for the key and the tooltip
const LABELS: Record<string, { icon: string; words: string }> = {
  halal: { icon: "☪", words: "halal" },
  non_halal: { icon: "NH", words: "non-halal" },
  veg: { icon: "🌱", words: "vegetarian" },
  vegan: { icon: "VG", words: "vegan" },
  fish: { icon: "🐟", words: "fish or seafood" },
};

type LabelIconsProps = {
  labels: string[]; // e.g. ["halal", "veg", "fish"] (already in order from the backend)
};

// The icons on one tile. Nothing is drawn when there are no labels.
export function LabelIcons({ labels }: LabelIconsProps) {
  // "filter" skips any label this file doesn't know, so a new backend label can't break the tile
  const known = labels.filter((label) => label in LABELS);
  if (known.length === 0) {
    return null;
  }
  return (
    <div className="label-icons">
      {known.map((label) => (
        // title = the tooltip when the mouse rests on the icon;
        // aria-label = what a screen reader says instead of "NH"
        <span
          key={label}
          className={`label-icon ${label}`}
          title={`Has ${LABELS[label].words} dishes`}
          aria-label={`Has ${LABELS[label].words} dishes`}
        >
          {LABELS[label].icon}
        </span>
      ))}
    </div>
  );
}

// The key above the tiles: every icon with its meaning
export function LabelKey() {
  return (
    <div className="label-key">
      {Object.entries(LABELS).map(([label, { icon, words }]) => (
        <span key={label}>
          <span className={`label-icon ${label}`} aria-hidden="true">
            {icon}
          </span>
          {words}
        </span>
      ))}
    </div>
  );
}
