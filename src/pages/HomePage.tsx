// HomePage.tsx
// The Home page: a short welcome, cuisine filter buttons, and every restaurant as a tile.
// NEW (screenshot 01): the welcome is now a "hero" box: heading and text on the left,
// 4 feature cards on the right; the cuisine buttons have emoji.
// Loads GET /api/restaurants (no login needed). Open restaurants come first (backend #28).
// NEW (#17): asks where to deliver (browser location or postcode), remembers it
// in a cookie for 30 days, then shows only restaurants that deliver there, nearest first.

import { useEffect, useState } from "react";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantCard } from "../types";
import RestaurantTile from "../components/RestaurantTile";
import { cuisineEmoji } from "../cuisineEmoji"; // NEW: the same emoji as the tiles
import LocationBar from "../components/LocationBar"; // NEW (#17)
import { loadLocation, LOCATION_CHANGED, saveLocation } from "../location"; // NEW (#17, #23)
import type { DeliveryLocation } from "../location"; // NEW (#17)
import "./HomePage.css"; // styles for the Home page and its tiles

// NEW (screenshot 01): the 4 feature cards in the hero box, in this order
const FEATURES = [
  {
    icon: "⚡",
    title: "Live countdown",
    text: "Prep time + pickup + ride, worked out for every order.",
  },
  {
    icon: "🥜",
    title: "Allergy filters",
    text: "Hide dishes with any of the 14 UK allergens.",
  },
  {
    icon: "🌱",
    title: "Veg, vegan, halal, non-halal",
    text: "Clear labels and filters on every dish.",
  },
  {
    icon: "⚡",
    title: "Snacks only, no waiting",
    text: "We only list food that is ready in 10 min or less.",
  },
];

function HomePage() {
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [restaurants, setRestaurants] = useState<RestaurantCard[]>([]);
  // Which cuisine button is pressed. "All" = no filter.
  const [cuisine, setCuisine] = useState("All");
  // NEW (#17): where to deliver. Starts with what the cookie remembers (null = don't know yet).
  // "() => loadLocation()" = read the cookie only once, when the page first opens.
  const [location, setLocation] = useState<DeliveryLocation | null>(() =>
    loadLocation(),
  );
  // NEW (#17): ask for the browser location straight away only on a FIRST visit (no cookie)
  const [askOnOpen] = useState(location === null);

  // NEW (#23): the navbar's "📍 address" pill can forget the address from any page.
  // Listen for that (the LOCATION_CHANGED event) and show the box to type a new one.
  useEffect(() => {
    const update = () => setLocation(loadLocation());
    window.addEventListener(LOCATION_CHANGED, update);
    return () => window.removeEventListener(LOCATION_CHANGED, update);
  }, []);

  // Load the restaurants when the page opens, and again whenever the location changes.
  // With a location: only those that deliver there, nearest first (backend #17).
  useEffect(() => {
    async function load() {
      setStatus({ state: "loading" });
      const path = location
        ? `/api/restaurants?lat=${location.latitude}&lng=${location.longitude}`
        : "/api/restaurants";
      const result = await getJson(path);
      setStatus(result.status);
      if (result.status.state === "success") {
        setRestaurants(result.data as RestaurantCard[]);
      }
    }
    load();
  }, [location]); // [location] = run again when the location changes

  // NEW (#17): the LocationBar found a location: remember it in the cookie and use it
  function handleFound(found: DeliveryLocation) {
    saveLocation(found);
    setLocation(found);
    setCuisine("All"); // the new list may not have the cuisine that was picked
  }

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
      {/* NEW (screenshot 01): the hero box. Left = what SnackTrack is,
          right = 4 feature cards (under the text on a phone) */}
      <section className="home-hero">
        <div className="hero-text">
          <span className="tag tag-time">
            ⚡ Every dish ready in 10 minutes or less
          </span>
          <h1>
            Hungry now? Snacks, drinks and quick bites at your door in ~20 min.
          </h1>
          <p className="hero-intro">
            SnackTrack only lists food that is fast to make: crisps, cold
            drinks, wraps, toasties, noodle pots and more. Watch a live
            countdown until it arrives.
          </p>
          <p className="muted small">
            No account needed to look around. You log in only when you check
            out.
          </p>
        </div>

        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="feature-card">
              <span className="feature-icon">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p className="muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* NEW (#17): no location yet -> ask for one.
          Once we have one, the navbar's 📍 pill shows it on every page (#23), so the
          Home page no longer repeats it (screenshot 01). */}
      {location === null && (
        <LocationBar onFound={handleFound} askOnOpen={askOnOpen} />
      )}

      {/* Cuisine filter buttons. The pressed one gets the "active" class (dark).
          NEW: each cuisine has its emoji in front ("All" has none) */}
      <div className="cuisine-filters">
        {cuisines.map((name) => (
          <button
            key={name}
            className={name === cuisine ? "chip active" : "chip"}
            onClick={() => setCuisine(name)}
          >
            {name === "All" ? name : `${cuisineEmoji(name)} ${name}`}
          </button>
        ))}
      </div>

      <div className="home-heading">
        {/* NEW: "Restaurants near IG1 4SF" when we know the postcode */}
        <h2>
          {location
            ? `Restaurants near ${location.postcode ?? "you"}`
            : "Restaurants"}
        </h2>
        {/* NEW: say how the list is sorted (backend #17, #28, #72) */}
        <span className="muted">
          {openCount} open now ·{" "}
          {location ? "quickest and nearest first" : "open first"}
        </span>
      </div>

      {/* Loading / error / nothing found / the tiles */}
      {status.state === "loading" && (
        <p className="muted">Loading restaurants...</p>
      )}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {status.state === "success" && shown.length === 0 && (
        <p className="muted">
          {/* NEW (#17): a friendlier message when nobody delivers to this location */}
          {location
            ? `No restaurants deliver to ${location.label} yet. Try another postcode.`
            : "No restaurants found."}
        </p>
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
