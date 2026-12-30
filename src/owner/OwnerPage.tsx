// OwnerPage.tsx (NEW #10)
// The Owner dashboard at /owner (restaurant owners only: App.tsx wraps it in RequireRole).
// 1. Loads MY restaurants: GET /api/owner/restaurants
// 2. Each restaurant card shows its status (Waiting for approval / Live / Rejected + reason),
//    with Edit, Remove and "Manage menu" (OwnerDishes)
// 3. "+ Add a restaurant" opens RestaurantForm
// NEW (#46): 4. each card shows the restaurant photo with "Choose a photo" (RestaurantPhoto)
// NEW (owner orders): 5. two tabs: "My restaurants" (all of the above) and "Today's orders"
//    (OwnerOrders, read-only and live)

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import OpeningHours from "../components/OpeningHours";
import OwnerDishes from "./OwnerDishes";
import OwnerOrders from "./OwnerOrders"; // NEW (owner orders)
import RestaurantForm from "./RestaurantForm";
import RestaurantPhoto from "./RestaurantPhoto"; // NEW (#46)
import { statusBadge } from "./ownerTypes";
import type { OwnerRestaurant } from "./ownerTypes";
import "./OwnerPage.css";

function OwnerPage() {
  const [restaurants, setRestaurants] = useState<OwnerRestaurant[]>([]);
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  // Which restaurant form is open: null = none, "new" = Add, or the restaurant being edited
  const [editing, setEditing] = useState<OwnerRestaurant | "new" | null>(null);
  // Which restaurant's menu is open (only one at a time keeps the page short)
  const [menuOpenFor, setMenuOpenFor] = useState<number | null>(null);
  // NEW (owner orders): which tab is showing
  const [tab, setTab] = useState<"restaurants" | "orders">("restaurants");

  // reloadCount: adding 1 to it makes the useEffect below run again = load the list again
  // (after a save or a remove). The loading itself happens inside the effect.
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount((count) => count + 1);

  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/owner/restaurants");
      setStatus(result.status);
      if (result.status.state === "success") {
        setRestaurants(result.data as OwnerRestaurant[]);
      }
    }
    load();
  }, [reloadCount]);

  function handleSaved() {
    setEditing(null);
    reload(); // the saved restaurant now shows "Waiting for approval"
  }

  async function remove(restaurant: OwnerRestaurant) {
    if (!window.confirm(`Take ${restaurant.name} off SnackTrack?`)) return;
    const result = await authFetch(`/api/owner/restaurants/${restaurant.id}`, {
      method: "DELETE",
    });
    setStatus(result.status);
    if (result.status.state === "success") reload();
  }

  return (
    <main className="page owner-page">
      <div className="owner-head">
        <div>
          <h1>Owner dashboard</h1>
          <p className="muted">
            New restaurants and dishes, and any changes, are checked by our team
            before customers see them.
          </p>
        </div>
        {editing === null && tab === "restaurants" && (
          <button
            type="button"
            className="owner-btn primary"
            onClick={() => setEditing("new")}
          >
            + Add a restaurant
          </button>
        )}
      </div>

      {/* NEW (owner orders): the two tabs */}
      <div className="owner-tabs">
        <button
          type="button"
          className={`owner-tab ${tab === "restaurants" ? "active" : ""}`}
          onClick={() => setTab("restaurants")}
        >
          🏪 My restaurants
        </button>
        <button
          type="button"
          className={`owner-tab ${tab === "orders" ? "active" : ""}`}
          onClick={() => setTab("orders")}
        >
          🧾 Today's orders
        </button>
      </div>

      {tab === "orders" && <OwnerOrders restaurants={restaurants} />}

      {tab === "restaurants" && editing === "new" && (
        <RestaurantForm
          restaurant={null}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {tab === "restaurants" && status.state === "loading" && (
        <p className="muted">Loading your restaurants...</p>
      )}
      {tab === "restaurants" && status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {tab === "restaurants" &&
        status.state === "success" &&
        restaurants.length === 0 &&
        editing === null && (
          <p className="muted">You haven't added a restaurant yet.</p>
        )}

      {/* The restaurant cards (only on the "My restaurants" tab) */}
      {tab === "restaurants" &&
        restaurants.map((restaurant) =>
          editing !== null &&
          editing !== "new" &&
          editing.id === restaurant.id ? (
            <RestaurantForm
              key={restaurant.id}
              restaurant={restaurant}
              onSaved={handleSaved}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <article key={restaurant.id} className="owner-card">
              <div className="owner-card-head">
                <div>
                  <h2>{restaurant.name}</h2>
                  <p className="muted">
                    {restaurant.cuisine} · {restaurant.address_line},{" "}
                    {restaurant.postcode} · delivers up to{" "}
                    {restaurant.delivery_radius_miles} mi
                  </p>
                </div>
                <span className={statusBadge(restaurant.status).className}>
                  {statusBadge(restaurant.status).text}
                </span>
              </div>

              {restaurant.status === "rejected" &&
                restaurant.rejection_reason && (
                  <p className="owner-reason">
                    Reason: {restaurant.rejection_reason}. Edit the restaurant
                    and send it again.
                  </p>
                )}

              {/* NEW (#46): the photo, the preview and the upload */}
              <RestaurantPhoto restaurant={restaurant} onSaved={reload} />

              <OpeningHours hours={restaurant.opening_hours} />

              <div className="owner-buttons">
                <button
                  type="button"
                  className="owner-btn"
                  onClick={() =>
                    setMenuOpenFor(
                      menuOpenFor === restaurant.id ? null : restaurant.id,
                    )
                  }
                >
                  {menuOpenFor === restaurant.id ? "Hide menu" : "Manage menu"}
                </button>
                <button
                  type="button"
                  className="owner-btn"
                  onClick={() => setEditing(restaurant)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="owner-btn danger"
                  onClick={() => remove(restaurant)}
                >
                  Remove
                </button>
              </div>

              {menuOpenFor === restaurant.id && (
                <OwnerDishes restaurantId={restaurant.id} />
              )}
            </article>
          ),
        )}
    </main>
  );
}

export default OwnerPage;
