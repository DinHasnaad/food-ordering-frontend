// HomePage.tsx
// The Home page: a short welcome, cuisine filter buttons, and every restaurant as a tile.
// NEW (screenshot 01): the welcome is now a "hero" box: heading and text on the left,
// 4 feature cards on the right; the cuisine buttons have emoji.
// NEW (#36): a search box in the hero. Results appear as you type (from 3 letters) or when
// Search is pressed, from GET /api/restaurants/search; they replace the restaurant list
// until the search is cleared.
// NEW (home diet filters): "🌱 Veg" and "🍗 Non-veg" buttons next to the cuisine buttons.
// They ask the backend (GET /api/restaurants?diet=veg) for restaurants with such dishes,
// and work together with a cuisine button. Searching "non-halal", "halal", "vegan" etc.
// is handled by the backend search (Rule 23), so the search box needed no change.
// NEW (halal buttons): "☪ Halal" and "Non-halal" buttons after the diet buttons
// (GET /api/restaurants?halal=halal). A diet button and a halal button can be on
// together; the backend keeps restaurants that pass both (Rules 25-26).
// Loads GET /api/restaurants (no login needed). Open restaurants come first (backend #28).
// NEW (tile labels): a key above the tiles explains the round label icons on each tile.
// NEW (#42): a "Ready fast near you" row of the 5 quickest dishes, above the restaurants.
// NEW (#17): asks where to deliver (browser location or postcode), remembers it
// in a cookie for 30 days, then shows only restaurants that deliver there, nearest first.

import { useEffect, useState } from "react";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { RestaurantCard, SearchResult } from "../types";
import RestaurantTile from "../components/RestaurantTile";
import { LabelKey } from "../components/LabelIcons"; // NEW (tile labels)
import ReadyFastRow from "../components/ReadyFastRow"; // NEW (#42)
import { cuisineEmoji } from "../cuisineEmoji"; // NEW: the same emoji as the tiles
import LocationBar from "../components/LocationBar"; // NEW (#17)
import { loadLocation, LOCATION_CHANGED, saveLocation } from "../location"; // NEW (#17, #23)
import type { DeliveryLocation } from "../location"; // NEW (#17)
import "./HomePage.css"; // styles for the Home page and its tiles

// NEW (home diet filters): the diet buttons and the value each one sends to the backend
type DietButton = "" | "veg" | "non_veg";
const DIET_BUTTONS: { value: "veg" | "non_veg"; label: string }[] = [
  { value: "veg", label: "🌱 Veg" },
  { value: "non_veg", label: "🍗 Non-veg" },
];

// NEW (halal buttons): the halal buttons and the value each one sends to the backend
type HalalButton = "" | "halal" | "non_halal";
const HALAL_BUTTONS: { value: "halal" | "non_halal"; label: string }[] = [
  { value: "halal", label: "☪ Halal" },
  { value: "non_halal", label: "Non-halal" },
];

// NEW (#36): search as you type only from this many letters (fewer = too many results)
const SEARCH_FROM_LETTERS = 3;
// NEW (#36): wait this long after the last key press before searching, so typing
// "pizza" sends ONE request, not five ("debounce")
const SEARCH_WAIT_MS = 300;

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
  // NEW (home diet filters): which diet button is pressed. "" = none.
  const [diet, setDiet] = useState<DietButton>("");
  // NEW (halal buttons): which halal button is pressed. "" = none.
  const [halal, setHalal] = useState<HalalButton>("");
  // NEW (#17): where to deliver. Starts with what the cookie remembers (null = don't know yet).
  // "() => loadLocation()" = read the cookie only once, when the page first opens.
  const [location, setLocation] = useState<DeliveryLocation | null>(() =>
    loadLocation(),
  );
  // NEW (#36): what is typed in the search box, the word last searched, and the results
  const [searchText, setSearchText] = useState("");
  const [searchedFor, setSearchedFor] = useState(""); // "" = no search: show the normal list
  const [searchStatus, setSearchStatus] = useState<ApiStatus>({
    state: "idle",
  });
  const [results, setResults] = useState<SearchResult[]>([]);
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
      // URLSearchParams builds "lat=..&lng=..&diet=veg" and makes each value safe
      const params = new URLSearchParams();
      if (location) {
        params.set("lat", String(location.latitude));
        params.set("lng", String(location.longitude));
      }
      if (diet !== "") {
        params.set("diet", diet); // NEW (home diet filters): backend Rule 22
      }
      if (halal !== "") {
        params.set("halal", halal); // NEW (halal buttons): backend Rule 25
      }
      const query = params.toString();
      const path = query ? `/api/restaurants?${query}` : "/api/restaurants";
      const result = await getJson(path);
      setStatus(result.status);
      if (result.status.state === "success") {
        setRestaurants(result.data as RestaurantCard[]);
      }
    }
    load();
  }, [location, diet, halal]); // run again when the location or a button changes

  // NEW (#36): ask the backend. Called by the timer below (typing) and by the Search button.
  // With a location, the backend keeps only restaurants that deliver there (Rule 16).
  async function runSearch(words: string) {
    const trimmed = words.trim();
    setSearchedFor(trimmed);
    if (trimmed === "") {
      setResults([]); // empty box: back to the normal restaurant list
      return;
    }
    setSearchStatus({ state: "loading" });
    // encodeURIComponent makes spaces and symbols safe in an address ("ham & cheese")
    let path = `/api/restaurants/search?q=${encodeURIComponent(trimmed)}`;
    if (location) {
      path += `&lat=${location.latitude}&lng=${location.longitude}`;
    }
    const result = await getJson(path);
    setSearchStatus(result.status);
    if (result.status.state === "success") {
      setResults(result.data as SearchResult[]);
    }
  }

  // NEW (#36): search as you type. Each key press restarts a 300 ms timer; the search
  // only runs when typing pauses. 1-2 letters do nothing; an empty box clears the search.
  // It also runs again when the location changes, so results match the new address.
  useEffect(() => {
    const words = searchText.trim();
    if (words !== "" && words.length < SEARCH_FROM_LETTERS) {
      return;
    }
    const timer = setTimeout(() => runSearch(words), SEARCH_WAIT_MS);
    return () => clearTimeout(timer); // a new key press cancels the old timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText, location]);

  // NEW (#36): pressing Search (or Enter) searches straight away, even with 2 letters
  function handleSearch(event: { preventDefault: () => void }) {
    event.preventDefault(); // stop the browser reloading the page
    runSearch(searchText);
  }

  // NEW (#17): the LocationBar found a location: remember it in the cookie and use it
  function handleFound(found: DeliveryLocation) {
    saveLocation(found);
    setLocation(found);
    setCuisine("All"); // the new list may not have the cuisine that was picked
  }

  // The filter buttons: "All" plus each cuisine once.
  // new Set(...) removes duplicates; [...] turns it back into a normal array.
  const cuisines = ["All", ...new Set(restaurants.map((r) => r.cuisine))];

  // NEW (home diet filters): pressing a diet button turns it on; pressing it again turns
  // it off. Only one can be on at a time.
  function toggleDiet(button: DietButton) {
    setDiet(diet === button ? "" : button);
  }

  // NEW (halal buttons): the same on/off idea for Halal and Non-halal (one at a time)
  function toggleHalal(button: HalalButton) {
    setHalal(halal === button ? "" : button);
  }

  // NEW (halal buttons): true when any diet or halal button is on
  const labelButtonOn = diet !== "" || halal !== "";

  // NEW (home diet filters): "All" clears the cuisine AND the diet button
  // NEW (halal buttons): ...and the halal button
  function showAll() {
    setCuisine("All");
    setDiet("");
    setHalal("");
  }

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
          {/* NEW (#36): the search box. A <form>, so Enter works as well as the button */}
          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="search"
              aria-label="Search dishes or restaurants"
              placeholder="🔎 Search dishes or restaurants, e.g. “wrap”"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <button type="submit" className="btn-primary">
              Search
            </button>
          </form>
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

      {/* NEW (#36): while a search is showing, the results replace the normal list */}
      {searchedFor !== "" && (
        <section className="search-results">
          <div className="home-heading">
            <h2>Results for “{searchedFor}”</h2>
            {/* Clear = empty the box; the timer above then brings the normal list back */}
            <button
              type="button"
              className="link-button"
              onClick={() => setSearchText("")}
            >
              ✕ Clear search
            </button>
          </div>
          {searchStatus.state === "loading" && (
            <p className="muted">Searching...</p>
          )}
          {searchStatus.state === "failure" && (
            <p className="form-message error">{searchStatus.message}</p>
          )}
          {searchStatus.state === "success" && results.length === 0 && (
            <p className="muted">
              Nothing found for “{searchedFor}”. Try another word, e.g. “wrap”,
              “pizza” or “chai”.
            </p>
          )}
          {/* NEW (tile labels): the key for the icons, only when there are results */}
          {results.length > 0 && <LabelKey />}
          {/* Each tile also lists the dishes that matched (🔎 Chicken Wrap, ...) */}
          <div className="restaurant-grid">
            {results.map((restaurant) => (
              <RestaurantTile
                key={restaurant.id}
                restaurant={restaurant}
                matchingDishes={restaurant.matching_dishes}
              />
            ))}
          </div>
        </section>
      )}

      {/* The normal list: only when no search is showing.
          <> ... </> groups several parts without adding an extra box to the page */}
      {searchedFor === "" && (
        <>
          {/* Cuisine filter buttons. The pressed one gets the "active" class (dark).
          NEW: each cuisine has its emoji in front ("All" has none) */}
          <div className="cuisine-filters">
            {/* "All" is pressed only when no cuisine AND no diet/halal button is on */}
            <button
              className={
                cuisine === "All" && !labelButtonOn ? "chip active" : "chip"
              }
              onClick={showAll}
            >
              All
            </button>
            {/* NEW (home diet filters): the two diet buttons, then a small gap */}
            {DIET_BUTTONS.map((button) => (
              <button
                key={button.value}
                className={
                  diet === button.value
                    ? `chip diet-chip ${button.value} active`
                    : `chip diet-chip ${button.value}`
                }
                aria-pressed={diet === button.value}
                onClick={() => toggleDiet(button.value)}
              >
                {button.label}
              </button>
            ))}
            {/* NEW (halal buttons): the two halal buttons, same style as the diet ones */}
            {HALAL_BUTTONS.map((button) => (
              <button
                key={button.value}
                className={
                  halal === button.value
                    ? `chip diet-chip ${button.value} active`
                    : `chip diet-chip ${button.value}`
                }
                aria-pressed={halal === button.value}
                onClick={() => toggleHalal(button.value)}
              >
                {button.label}
              </button>
            ))}
            <span className="chip-gap" aria-hidden="true" />
            {/* The cuisine buttons ("All" is already shown above, so it is skipped) */}
            {cuisines
              .filter((name) => name !== "All")
              .map((name) => (
                <button
                  key={name}
                  className={name === cuisine ? "chip active" : "chip"}
                  onClick={() => setCuisine(name)}
                >
                  {`${cuisineEmoji(name)} ${name}`}
                </button>
              ))}
          </div>

          {/* NEW (#42): the 5 quickest dishes nearby (hidden when there are none) */}
          <ReadyFastRow location={location} />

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
              {labelButtonOn
                ? "No restaurants match these buttons. Press All to see every restaurant."
                : location
                  ? `No restaurants deliver to ${location.label} yet. Try another postcode.`
                  : "No restaurants found."}
            </p>
          )}

          {/* NEW (tile labels): the key for the icons, only when there are tiles */}
          {shown.length > 0 && <LabelKey />}

          <div className="restaurant-grid">
            {shown.map((restaurant) => (
              <RestaurantTile key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default HomePage;
