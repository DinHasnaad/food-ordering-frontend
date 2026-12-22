// MenuPage.tsx
// One restaurant's menu, e.g. /restaurants/1
// Loads GET /api/restaurants/{id}/menu (no login needed) and shows
// the restaurant at the top, then each section with its dish cards.
// #28: the header also shows the weekly opening hours, and when the
// restaurant is closed every Add button is switched off ("Closed right now").
// NEW (#9, screenshot 02): the filters sit in a "Filter dishes" panel on the LEFT
// (on top on a phone): Diet, Halal and "Free from" allergen tick boxes, plus
// "Showing 8 of 9 dishes" so the customer knows something was hidden.

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantMenu } from "../types";
import DishCard from "../components/DishCard";
import OpeningHours from "../components/OpeningHours";
import RatingBadge from "../components/RatingBadge"; // NEW (#38) // NEW (#28): the weekly hours list

import "./MenuPage.css"; // styles for the Menu page and its dish cards

// NEW (#37): the filter buttons. "value" is what the backend expects, "" = All (no filter).
const DIET_FILTERS = [
  { label: "All", value: "" },
  { label: "🥕 Vegetarian", value: "vegetarian" },
  { label: "🌱 Vegan", value: "vegan" },
  { label: "Non-veg", value: "non_veg" },
];
const HALAL_FILTERS = [
  { label: "All", value: "" },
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
  // NEW (#9): how many dishes the restaurant has with NO filter (the "of 9" in "Showing 8 of 9")
  const [totalDishes, setTotalDishes] = useState(0);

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
      const result = await getJson(`/api/restaurants/${id}/menu?${params}`);
      setStatus(result.status);
      if (result.status.state === "success") {
        setMenu(result.data as RestaurantMenu);
      }
    }
    load();
  }, [id, diet, halal, freeFrom]); // run again when the id or a filter changes

  // NEW (#9): count the dishes once per restaurant, with no filters, for "Showing X of Y"
  useEffect(() => {
    async function loadTotal() {
      const result = await getJson(`/api/restaurants/${id}/menu`);
      if (result.status.state === "success") {
        setTotalDishes(countDishes(result.data as RestaurantMenu));
      }
    }
    loadTotal();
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
      {/* Breadcrumb: Home › Wrap Rapid. Link (not a plain link) changes page without reloading the whole site */}
      <p className="breadcrumb">
        <Link to="/">Home</Link> › <strong>{menu.name}</strong>
      </p>

      {/* Restaurant header card */}
      <section className="restaurant-head">
        <h1>{menu.name}</h1>
        {/* NEW (#38): average stars and how many ratings, or "New" */}
        <RatingBadge average={menu.rating_average} count={menu.rating_count} />
        <p className="muted">
          {menu.cuisine} · Delivery £{menu.delivery_fee.toFixed(2)}
        </p>
        {/* NEW (#3): where the restaurant is */}
        <p className="muted">
          📍 {menu.address_line}, {menu.postcode}
        </p>
        {/* Green when open, grey when closed (worked out by the backend, #28) */}
        <span className={menu.is_open ? "tag tag-open" : "tag tag-closed"}>
          🕒 {menu.open_label}
        </span>
        {/* NEW (#28): click "Opening hours" to see every day of the week */}
        <OpeningHours hours={menu.opening_hours} />
      </section>

      {/* NEW (#9): two columns on a laptop: the filter panel left, the dishes right */}
      <div className="menu-layout">
        <aside className="filter-panel">
          <h3>Filter dishes</h3>

          {/* #37: Diet and Halal buttons. They work together, e.g. Non-veg + Halal. */}
          <p className="filter-label">Diet</p>
          <div className="filter-row">
            {DIET_FILTERS.map((filter) => (
              <button
                key={filter.value}
                className={filter.value === diet ? "chip active" : "chip"}
                onClick={() => setDiet(filter.value)}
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

          {/* NEW (#9): e.g. "Showing 8 of 9 dishes (1 hidden)" */}
          <p className="filter-count muted">
            Showing {countDishes(menu)} of {totalDishes} dishes
            {totalDishes > countDishes(menu) &&
              ` (${totalDishes - countDishes(menu)} hidden)`}
          </p>
        </aside>

        <div className="menu-dishes">
          {/* #37: nothing left after filtering */}
          {menu.sections.length === 0 && (
            <p className="muted">No dishes match these filters.</p>
          )}

          {/* One block per section: heading, then a grid of dish cards */}
          {menu.sections.map((section) => (
            // key = a unique name React uses to keep track of each item in a list
            <section key={section.section}>
              <h2>{section.section}</h2>
              <div className="dish-grid">
                {section.items.map((dish) => (
                  // NEW (#28): restaurantOpen tells each card if it can be added right now
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    restaurantOpen={menu.is_open}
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
