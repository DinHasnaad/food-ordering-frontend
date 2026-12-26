// AdminPage.tsx (NEW #11)
// The admin's Pending page at /admin (admins only: App.tsx wraps it in RequireRole).
// 1. Loads everything waiting for a check: GET /api/admin/pending
// 2. Shows each pending restaurant and each pending dish with its details
// 3. Approve / Reject (with a reason) for each one, using ReviewButtons
// NEW (#46): a restaurant shows its photo (the admin checks it is suitable) and a dish its emoji.
// NEW (backend #48): 4. the "Platform fees" form at the top (FeeSettings)
// NEW (backend #105): 5. a link to the System health page (/admin/health)

import { useEffect, useState } from "react";
import { Link } from "react-router-dom"; // NEW (#105)
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import OpeningHours from "../components/OpeningHours";
import { cuisineEmoji } from "../cuisineEmoji"; // NEW (#46)
import { allergenLabel, dishEmoji } from "../dishLabels"; // CHANGED (#46): + dishEmoji
import FeeSettings from "./FeeSettings"; // NEW (#48)
import ReviewButtons from "./ReviewButtons";
import type { Pending } from "./adminTypes";
import "../owner/OwnerPage.css"; // the same cards and buttons as the Owner dashboard
import "./AdminPage.css";

function AdminPage() {
  const [pending, setPending] = useState<Pending>({
    restaurants: [],
    dishes: [],
  });
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [message, setMessage] = useState(""); // green line after an approve / reject
  // reloadCount: adding 1 makes the useEffect below load the list again (same idea as OwnerPage)
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/admin/pending");
      setStatus(result.status);
      if (result.status.state === "success") {
        setPending(result.data as Pending);
      }
    }
    load();
  }, [reloadCount]);

  // After an approve / reject: show what happened and reload (that item leaves the list)
  function handleDone(text: string) {
    setMessage(text);
    setReloadCount((count) => count + 1);
  }

  const nothingWaiting =
    status.state === "success" &&
    pending.restaurants.length === 0 &&
    pending.dishes.length === 0;

  return (
    <main className="page owner-page">
      {/* NEW (#48): the platform fees, above the approval list */}
      <h1>Admin</h1>
      {/* NEW (#105): is everything running? */}
      <Link to="/admin/health" className="health-link">
        🩺 System health →
      </Link>
      <FeeSettings />

      <h2 className="admin-heading">Waiting for approval</h2>
      <p className="muted">
        Customers only see a restaurant or dish after it is approved here. Any
        change by an owner comes back to this list.
      </p>

      {message && <p className="form-message success">{message}</p>}
      {status.state === "loading" && <p className="muted">Loading...</p>}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {nothingWaiting && (
        <p className="muted">Nothing is waiting. All caught up!</p>
      )}

      {/* ---------- Restaurants ---------- */}
      {pending.restaurants.length > 0 && (
        <h2 className="admin-heading">
          Restaurants ({pending.restaurants.length})
        </h2>
      )}
      {pending.restaurants.map((restaurant) => (
        <article key={restaurant.id} className="owner-card">
          {/* NEW (#46): the photo the owner uploaded, or the cuisine emoji if none */}
          <div className="owner-photo-frame admin-photo">
            {restaurant.photo_url ? (
              <img src={restaurant.photo_url} alt={restaurant.name} />
            ) : (
              <span>{cuisineEmoji(restaurant.cuisine)}</span>
            )}
          </div>
          <h2>{restaurant.name}</h2>
          <p className="muted">
            {restaurant.cuisine} · {restaurant.address_line},{" "}
            {restaurant.postcode} · delivers up to{" "}
            {restaurant.delivery_radius_miles} mi
          </p>
          {restaurant.description && <p>{restaurant.description}</p>}
          <OpeningHours hours={restaurant.opening_hours} />
          <ReviewButtons
            kind="restaurants"
            id={restaurant.id}
            name={restaurant.name}
            onDone={handleDone}
          />
        </article>
      ))}

      {/* ---------- Dishes ---------- */}
      {pending.dishes.length > 0 && (
        <h2 className="admin-heading">Dishes ({pending.dishes.length})</h2>
      )}
      {pending.dishes.map((dish) => (
        <article key={dish.id} className="owner-card">
          {/* NEW (#46): the emoji the owner picked */}
          <h2>
            {dishEmoji(dish.name, dish.section, dish.emoji)} {dish.name}
          </h2>
          <p className="muted">
            {dish.restaurant_name} · {dish.section} · £{dish.price.toFixed(2)} ·{" "}
            {dish.prep_minutes} min · {dish.diet_type.replace("_", "-")} ·{" "}
            {dish.halal_status.replace("_", " ")}
          </p>
          {dish.description && <p>{dish.description}</p>}
          {/* Allergens matter most: customers filter on them, so show them clearly */}
          <p className="admin-allergens">
            {dish.allergens.length > 0
              ? `Contains: ${dish.allergens.map(allergenLabel).join(", ")}`
              : "No listed allergens"}
          </p>
          <ReviewButtons
            kind="dishes"
            id={dish.id}
            name={dish.name}
            onDone={handleDone}
          />
        </article>
      ))}
    </main>
  );
}

export default AdminPage;
