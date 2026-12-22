// MenuPage.tsx
// One restaurant's menu, e.g. /restaurants/1
// Loads GET /api/restaurants/{id}/menu (no login needed) and shows
// the restaurant at the top, then each section with its dish cards.
// #28: the header also shows the weekly opening hours, and when the
// restaurant is closed every Add button is switched off ("Closed right now").
// NEW (#9, screenshot 02): the filters sit in a "Filter dishes" panel on the LEFT
// (on top on a phone): Diet, Halal and "Free from" allergen tick boxes, plus
// "Showing 8 of 9 dishes" so the customer knows something was hidden.
// NEW (menu polish, screenshot 02): the header has the restaurant's picture, stars and
// details on one line, "Dishes ready in 5-8 min" / "Halal kitchen" / open tags and the
// latest review on the right. Mains are big cards; starters, desserts and drinks are
// smaller ones, 4 in a row.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantMenu } from "../types";
import DishCard from "../components/DishCard";
import OpeningHours from "../components/OpeningHours";
import { cuisineEmoji } from "../cuisineEmoji"; // NEW (menu header): picture placeholder
import { loadLocation } from "../location"; // NEW (menu header): for "0.8 mi away"

import "./MenuPage.css"; // styles for the Menu page and its dish cards

// NEW (#37): the filter buttons. "value" is what the backend expects.
// CHANGED (#9, screenshot 02): Diet has only Vegetarian and Vegan, and each button
// switches on and off (pressing the pressed one again = no diet filter).
const DIET_FILTERS = [
  { label: "🥕 Vegetarian", value: "vegetarian" },
  { label: "🌱 Vegan", value: "vegan" },
];
// CHANGED (#9, screenshot 02): "Any" instead of "All" ("" = no halal filter)
const HALAL_FILTERS = [
  { label: "Any", value: "" },
  { label: "☪ Halal", value: "halal" },
  { label: "Non-halal", value: "non_halal" },
];

// NEW (#9): the 14 UK allergens. "value" is the name the backend expects (?free_from=...),
// "label" is what the customer reads. The first 6 are the most common; the other 8
// appear after pressing "+ 8 more" (screenshot 02), so the panel stays short.
const ALLERGENS = [
  { label: "Peanuts", value: "peanuts" },
  { label: "Tree nuts", value: "tree nuts" },
  { label: "Milk", value: "milk" },
  { label: "Eggs", value: "eggs" },
  { label: "Gluten", value: "cereals containing gluten" },
  { label: "Fish", value: "fish" },
  { label: "Crustaceans", value: "crustaceans" },
  { label: "Molluscs", value: "molluscs" },
  { label: "Sesame", value: "sesame" },
  { label: "Soya", value: "soya" },
  { label: "Mustard", value: "mustard" },
  { label: "Celery", value: "celery" },
  { label: "Lupin", value: "lupin" },
  { label: "Sulphites", value: "sulphites" },
];
const ALLERGENS_SHOWN_FIRST = 6;

// NEW (#9): how many dishes a menu has, adding up every section
function countDishes(menu: RestaurantMenu | null): number {
  if (menu === null) return 0;
  return menu.sections.reduce(
    (total, section) => total + section.items.length,
    0,
  );
}

// NEW (#9): the reason dishes are hidden, for "(1 hidden: contains peanuts)".
// Compares the full menu with the filtered one: every dish that is missing was hidden.
// If a missing dish contains a ticked allergen, that allergen is named;
// otherwise it was hidden by the Diet or Halal buttons.
function hiddenReason(
  fullMenu: RestaurantMenu | null,
  shownMenu: RestaurantMenu,
  freeFrom: string[],
): string {
  if (fullMenu === null) return "";
  // the ids of the dishes on screen; a Set makes "is this id shown?" quick to check
  const shownIds = new Set(
    shownMenu.sections.flatMap((section) =>
      section.items.map((dish) => dish.id),
    ),
  );
  const hidden = fullMenu.sections
    .flatMap((section) => section.items)
    .filter((dish) => !shownIds.has(dish.id));
  if (hidden.length === 0) return "";

  // Split the hidden dishes: those with a ticked allergen, and the rest
  // (which the Diet or Halal buttons hid)
  const allergensFound = new Set<string>(); // each allergen named once
  let byAllergen = 0;
  for (const dish of hidden) {
    const ticked = dish.allergens.filter((allergen) =>
      freeFrom.includes(allergen.name),
    );
    if (ticked.length > 0) byAllergen += 1;
    ticked.forEach((allergen) => allergensFound.add(allergen.name));
  }
  const byDietOrHalal = hidden.length - byAllergen;

  // show the short label ("gluten"), not the long backend name
  const labels = ALLERGENS.filter((allergen) =>
    allergensFound.has(allergen.value),
  ).map((allergen) => allergen.label.toLowerCase());

  // e.g. "(1 hidden: contains peanuts)" or "(4 hidden: 2 contain milk, 2 by diet or halal)"
  const reasons: string[] = [];
  if (byAllergen > 0) {
    reasons.push(
      byDietOrHalal > 0
        ? `${byAllergen} contain ${labels.join(", ")}`
        : `contains ${labels.join(", ")}`,
    );
  }
  if (byDietOrHalal > 0) {
    reasons.push(
      byAllergen > 0
        ? `${byDietOrHalal} by diet or halal`
        : "diet or halal filter",
    );
  }
  return ` (${hidden.length} hidden: ${reasons.join(", ")})`;
}

// NEW (#9): a section heading as an id for "Jump to", e.g. "Cold drinks" -> "section-cold-drinks"
function sectionId(name: string): string {
  return `section-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

// NEW (menu header): "Dishes ready in 5-8 min" from the quickest and slowest available dish
function readyRangeLabel(menu: RestaurantMenu): string {
  const minutes = menu.sections
    .flatMap((section) => section.items)
    .filter((dish) => dish.is_available)
    .map((dish) => dish.prep_minutes);
  if (minutes.length === 0) return "";
  const quickest = Math.min(...minutes); // ... spreads the list into separate numbers
  const slowest = Math.max(...minutes);
  if (slowest === 0) return "Dishes ready now";
  if (quickest === slowest) return `Dishes ready in ${slowest} min`;
  return `Dishes ready in ${quickest}–${slowest} min`;
}

// NEW (menu header): a "Halal kitchen" = at least one halal dish and NO non-halal dish
// (meat-free dishes, "not_applicable", are fine)
function isHalalKitchen(menu: RestaurantMenu): boolean {
  const dishes = menu.sections.flatMap((section) => section.items);
  return (
    dishes.some((dish) => dish.halal_status === "halal") &&
    !dishes.some((dish) => dish.halal_status === "non_halal")
  );
}

// NEW (menu polish): the big cards are for mains; the rest use the small "compact" card
const BIG_CARD_SECTIONS = ["Mains"];

function MenuPage() {
  // useParams reads the :id part of the address, e.g. "1" from /restaurants/1
  const { id } = useParams();

  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [menu, setMenu] = useState<RestaurantMenu | null>(null);
  // NEW (#37): which filter buttons are pressed ("" = All)
  const [diet, setDiet] = useState("");
  const [halal, setHalal] = useState("");
  // NEW (#9): the allergens ticked in "Free from", e.g. ["peanuts", "milk"]
  const [freeFrom, setFreeFrom] = useState<string[]>([]);
  // NEW (#9): false = only the first 6 allergens are listed
  const [showAllAllergens, setShowAllAllergens] = useState(false);
  // NEW (#9): the whole menu with NO filter: gives the "of 9" in "Showing 8 of 9"
  // and tells which dishes were hidden
  const [fullMenu, setFullMenu] = useState<RestaurantMenu | null>(null);

  // Load the menu when the page opens, and again if the id or a filter changes.
  // NEW (#37): the filters go to the backend, e.g. ?diet=non_veg&halal=halal
  // (no setStatus "loading" here any more, so the page doesn't flash while a filter loads)
  useEffect(() => {
    async function load() {
      // URLSearchParams builds the "?diet=...&halal=..." part for us. Empty filters are left out.
      const params = new URLSearchParams();
      if (diet !== "") params.set("diet", diet);
      if (halal !== "") params.set("halal", halal);
      // NEW (#9): the ticked allergens as one comma list, e.g. free_from=peanuts,milk
      if (freeFrom.length > 0) params.set("free_from", freeFrom.join(","));
      // NEW (menu header): where the customer is, so the backend can add "0.8 mi away"
      const location = loadLocation();
      if (location) {
        params.set("lat", String(location.latitude));
        params.set("lng", String(location.longitude));
      }
      const result = await getJson(`/api/restaurants/${id}/menu?${params}`);
      setStatus(result.status);
      if (result.status.state === "success") {
        setMenu(result.data as RestaurantMenu);
      }
    }
    load();
  }, [id, diet, halal, freeFrom]); // run again when the id or a filter changes

  // NEW (#9): load the whole menu once per restaurant, with no filters, for "Showing X of Y"
  useEffect(() => {
    async function loadFullMenu() {
      const result = await getJson(`/api/restaurants/${id}/menu`);
      if (result.status.state === "success") {
        setFullMenu(result.data as RestaurantMenu);
      }
    }
    loadFullMenu();
  }, [id]);

  // NEW (#9): tick or untick one allergen. A NEW array is made each time
  // (React only notices a change when the state is a new array, not the same one edited)
  function toggleAllergen(value: string) {
    setFreeFrom(
      (ticked) =>
        ticked.includes(value)
          ? ticked.filter((name) => name !== value) // was ticked -> take it out
          : [...ticked, value], // was not ticked -> add it
    );
  }

  // While loading, or if it failed (e.g. 404 "Restaurant not found"), show only a message
  if (status.state === "loading") {
    return (
      <main className="page">
        <p className="muted">Loading menu...</p>
      </main>
    );
  }
  if (status.state === "failure" || menu === null) {
    return (
      <main className="page">
        <p className="form-message error">
          {status.state === "failure"
            ? status.message
            : "Something went wrong."}
        </p>
      </main>
    );
  }

  return (
    <main className="page">
      {/* Breadcrumb: Home › Wraps › Wrap Rapid. Link (not a plain link) changes page
          without reloading the whole site. NEW: the cuisine in the middle (screenshot 02) */}
      <p className="breadcrumb">
        <Link to="/">Home</Link> › {menu.cuisine} › <strong>{menu.name}</strong>
      </p>

      {/* Restaurant header card. CHANGED (screenshot 02): picture | details | latest review */}
      <section className="restaurant-head">
        {/* the photo, or the cuisine emoji until owners upload photos */}
        <div className="head-photo photo-pink">
          {menu.photo_url ? (
            <img src={menu.photo_url} alt={menu.name} />
          ) : (
            <span>{cuisineEmoji(menu.cuisine)}</span>
          )}
        </div>

        <div className="head-details">
          <h1>{menu.name}</h1>
          {/* One line: ★ 4.6 (212 ratings) · description · 0.8 mi away · Delivery £1.49.
              #38: "✨ New" when nobody has rated it yet */}
          <p className="head-line muted">
            {menu.rating_average !== null && menu.rating_count > 0 ? (
              <>
                <span className="stars">
                  ★ {menu.rating_average.toFixed(1)}
                </span>{" "}
                ({menu.rating_count} ratings)
              </>
            ) : (
              <span className="tag tag-new-rating">✨ New</span>
            )}
            {" · "}
            {menu.description ?? menu.cuisine}
            {/* only when we know where the customer is (backend Rule 14) */}
            {menu.distance_miles !== null &&
              ` · ${menu.distance_miles} mi away`}
            {` · Delivery £${menu.delivery_fee.toFixed(2)}`}
          </p>

          {/* The three tags. "Ready in" and "Halal kitchen" use the whole menu (no filters) */}
          <div className="head-tags">
            {readyRangeLabel(fullMenu ?? menu) !== "" && (
              <span className="tag tag-time">
                ⚡ {readyRangeLabel(fullMenu ?? menu)}
              </span>
            )}
            {isHalalKitchen(fullMenu ?? menu) && (
              <span className="tag tag-halal">☪ Halal kitchen</span>
            )}
            {/* Green when open, grey when closed (worked out by the backend, #28) */}
            <span className={menu.is_open ? "tag tag-open" : "tag tag-closed"}>
              ● {menu.open_label}
            </span>
          </div>

          {/* #3 address and #28 weekly hours: kept, small, under the tags */}
          <div className="head-extra">
            <span className="muted">
              📍 {menu.address_line}, {menu.postcode}
            </span>
            <OpeningHours hours={menu.opening_hours} />
          </div>
        </div>

        {/* NEW: the newest written review (backend Rule 15); hidden when there is none.
            "★".repeat(5) = "★★★★★"; the rest are empty stars */}
        {menu.latest_review && (
          <div className="latest-review">
            <p>“{menu.latest_review.comment}”</p>
            <p className="muted">
              Latest review ·{" "}
              {"★".repeat(menu.latest_review.stars) +
                "☆".repeat(5 - menu.latest_review.stars)}
            </p>
          </div>
        )}
      </section>

      {/* NEW (#9): two columns on a laptop: the filter panel left, the dishes right */}
      <div className="menu-layout">
        {/* NEW (#9): the left column = the filter panel + the "Jump to" box */}
        <div className="menu-side">
          <aside className="filter-panel">
            <h3>Filter dishes</h3>

            {/* #37: Diet and Halal buttons. They work together, e.g. Vegan + Halal. */}
            <p className="filter-label">Diet</p>
            <div className="filter-row">
              {DIET_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  className={filter.value === diet ? "chip active" : "chip"}
                  // CHANGED (#9): pressed again = off ("" = no diet filter)
                  onClick={() =>
                    setDiet(filter.value === diet ? "" : filter.value)
                  }
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <p className="filter-label">Halal</p>
            <div className="filter-row">
              {HALAL_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  className={filter.value === halal ? "chip active" : "chip"}
                  onClick={() => setHalal(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {/* NEW (#9): one tick box per allergen. A ticked allergen hides every dish
              that contains it (backend Rule 7). */}
            <p className="filter-label">Free from (allergens)</p>
            <div className="allergen-list">
              {(showAllAllergens
                ? ALLERGENS
                : ALLERGENS.slice(0, ALLERGENS_SHOWN_FIRST)
              ).map((allergen) => (
                <label key={allergen.value} className="allergen-option">
                  <input
                    type="checkbox"
                    checked={freeFrom.includes(allergen.value)}
                    onChange={() => toggleAllergen(allergen.value)}
                  />
                  {allergen.label}
                </label>
              ))}
              <button
                type="button"
                className="link-button"
                onClick={() => setShowAllAllergens(!showAllAllergens)}
              >
                {showAllAllergens
                  ? "Show fewer"
                  : `+ ${ALLERGENS.length - ALLERGENS_SHOWN_FIRST} more`}
              </button>
            </div>

            {/* NEW (#9): e.g. "Showing 8 of 9 dishes (1 hidden: contains peanuts)" */}
            <p className="filter-count muted">
              Showing {countDishes(menu)} of {countDishes(fullMenu)} dishes
              {hiddenReason(fullMenu, menu, freeFrom)}
            </p>
          </aside>

          {/* NEW (#9, screenshot 02): "Jump to" box under the panel. Each section with
            how many dishes it shows; clicking one scrolls down to it. */}
          {menu.sections.length > 0 && (
            <nav className="jump-to">
              <p className="filter-label">Jump to</p>
              {menu.sections.map((section) => (
                <button
                  key={section.section}
                  type="button"
                  className="link-button"
                  onClick={() =>
                    document
                      .getElementById(sectionId(section.section))
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  {section.section} ({section.items.length})
                </button>
              ))}
            </nav>
          )}
        </div>

        <div className="menu-dishes">
          {/* #37: nothing left after filtering */}
          {menu.sections.length === 0 && (
            <p className="muted">No dishes match these filters.</p>
          )}

          {/* One block per section: heading, then a grid of dish cards */}
          {menu.sections.map((section) => (
            // key = a unique name React uses to keep track of each item in a list
            // NEW (#9): the id lets "Jump to" find this section
            <section key={section.section} id={sectionId(section.section)}>
              <h2>{section.section}</h2>
              {/* NEW (menu polish): "compact" = 4 small cards in a row */}
              <div
                className={
                  BIG_CARD_SECTIONS.includes(section.section)
                    ? "dish-grid"
                    : "dish-grid compact"
                }
              >
                {section.items.map((dish) => (
                  // NEW (#28): restaurantOpen tells each card if it can be added right now
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    restaurantOpen={menu.is_open}
                    compact={!BIG_CARD_SECTIONS.includes(section.section)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export default MenuPage;
