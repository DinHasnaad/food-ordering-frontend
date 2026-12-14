// MenuPage.tsx
// One restaurant's menu, e.g. /restaurants/1
// Loads GET /api/restaurants/{id}/menu (no login needed) and shows
// the restaurant at the top, then each section with its dish cards.
// #28: the header also shows the weekly opening hours, and when the
// restaurant is closed every Add button is switched off ("Closed right now").

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantMenu } from "../types";
import DishCard from "../components/DishCard";
import OpeningHours from "../components/OpeningHours"; // NEW (#28): the weekly hours list

import "./MenuPage.css"; // styles for the Menu page and its dish cards

function MenuPage() {
  // useParams reads the :id part of the address, e.g. "1" from /restaurants/1
  const { id } = useParams();

  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [menu, setMenu] = useState<RestaurantMenu | null>(null);

  // Load the menu when the page opens, and again if the id in the address changes
  useEffect(() => {
    async function load() {
      setStatus({ state: "loading" });
      const result = await getJson(`/api/restaurants/${id}/menu`);
      setStatus(result.status);
      if (result.status.state === "success") {
        setMenu(result.data as RestaurantMenu);
      }
    }
    load();
  }, [id]); // [id] = run again when id changes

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
    </main>
  );
}

export default MenuPage;
