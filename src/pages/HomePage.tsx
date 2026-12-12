// HomePage.tsx
// The Home page: a short welcome, cuisine filter buttons, and every restaurant as a tile.
// Loads GET /api/restaurants (no login needed). Open restaurants come first (backend #28).
// Showing only restaurants near you (location / postcode) comes with #17.

import { useEffect, useState } from "react";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantCard } from "../types";
import RestaurantTile from "../components/RestaurantTile";
import "./HomePage.css"; // styles for the Home page and its tiles

function HomePage() {
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [restaurants, setRestaurants] = useState<RestaurantCard[]>([]);
  // Which cuisine button is pressed. "All" = no filter.
  const [cuisine, setCuisine] = useState("All");

  // Load the restaurants once, when the page opens
  useEffect(() => {
    async function load() {
      const result = await getJson("/api/restaurants");
      setStatus(result.status);
      if (result.status.state === "success") {
        setRestaurants(result.data as RestaurantCard[]);
      }
    }
    load();
  }, []);

  // The filter buttons: "All" plus each cuisine once.
  // new Set(...) removes duplicates; [...] turns it back into a normal array.
  const cuisines = ["All", ...new Set(restaurants.map((r) => r.cuisine))];

  // The tiles to show: all of them, or only the chosen cuisine
  const shown =
    cuisine === "All"
      ? restaurants
      : restaurants.filter((r) => r.cuisine === cuisine);

  // How many are open right now (for the line above the tiles)
  const openCount = restaurants.filter((r) => r.is_open).length;

  return (
    <main className="page">
      {/* Short welcome: kept small so the restaurants are visible at first sight */}
      <section className="home-hero">
        <span className="tag tag-time">
          ⚡ Every dish ready in 10 minutes or less
        </span>
        <h1>
          Hungry now? Snacks, drinks and quick bites at your door in ~20 min.
        </h1>
        <p className="muted">
          No account needed to look around. You log in only when you check out.
        </p>
      </section>

      {/* Cuisine filter buttons. The pressed one gets the "active" class (dark). */}
      <div className="cuisine-filters">
        {cuisines.map((name) => (
          <button
            key={name}
            className={name === cuisine ? "chip active" : "chip"}
            onClick={() => setCuisine(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="home-heading">
        <h2>Restaurants</h2>
        <span className="muted">{openCount} open now</span>
      </div>

      {/* Loading / error / nothing found / the tiles */}
      {status.state === "loading" && (
        <p className="muted">Loading restaurants...</p>
      )}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {status.state === "success" && shown.length === 0 && (
        <p className="muted">No restaurants found.</p>
      )}

      <div className="restaurant-grid">
        {shown.map((restaurant) => (
          <RestaurantTile key={restaurant.id} restaurant={restaurant} />
        ))}
      </div>
    </main>
  );
}

export default HomePage;
