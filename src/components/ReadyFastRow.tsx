// ReadyFastRow.tsx (#42)
// The Home page row "Ready fast near you" (screenshot 01): up to 5 dishes with the
// shortest prep time, one per open restaurant that delivers to the customer.
// The backend picks them (GET /api/restaurants/ready-fast, Rules 18-20).
// Clicking a dish opens its restaurant's menu, where it can be added to the cart.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getJson } from "../api";
import type { ReadyFastDish } from "../types";
import type { DeliveryLocation } from "../location";
import { dishEmoji, photoColour, prepLabel } from "../dishLabels";

type ReadyFastRowProps = {
  location: DeliveryLocation | null; // null = we don't know where the customer is yet
};

function ReadyFastRow({ location }: ReadyFastRowProps) {
  const [dishes, setDishes] = useState<ReadyFastDish[]>([]);

  // Load the row when the page opens, and again when the location changes
  useEffect(() => {
    async function load() {
      const path = location
        ? `/api/restaurants/ready-fast?lat=${location.latitude}&lng=${location.longitude}`
        : "/api/restaurants/ready-fast";
      const result = await getJson(path);
      // On an error the row just stays hidden: the restaurant list below still works
      setDishes(
        result.status.state === "success"
          ? (result.data as ReadyFastDish[])
          : [],
      );
    }
    load();
  }, [location]);

  // Nothing open nearby (e.g. late at night): no empty heading, the row is simply left out
  if (dishes.length === 0) {
    return null;
  }

  return (
    <section className="ready-fast">
      <div className="home-heading">
        <h2>Ready fast near you</h2>
        <span className="muted">Dishes with the shortest prep time</span>
      </div>
      <div className="ready-fast-grid">
        {dishes.map((dish) => (
          <Link
            key={dish.id}
            to={`/restaurants/${dish.restaurant_id}`}
            className="ready-fast-card"
          >
            <div className={`ready-fast-photo ${photoColour(dish.id)}`}>
              {/* CHANGED (#46): the owner's picked emoji first, else a guess from the name */}
              {dishEmoji(dish.name, dish.section, dish.emoji)}
            </div>
            <h3>{dish.name}</h3>
            <p className="muted">
              {dish.restaurant_name}
              {dish.halal_status === "non_halal" && (
                <span className="tag tag-plain">Non-halal</span>
              )}
            </p>
            <div className="ready-fast-bottom">
              {/* Green for "Ready now", the usual orange for a few minutes */}
              <span
                className={
                  dish.prep_minutes === 0 ? "tag tag-open" : "tag tag-time"
                }
              >
                ⚡ {prepLabel(dish.prep_minutes)}
              </span>
              <b>£{dish.price.toFixed(2)}</b>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default ReadyFastRow;
