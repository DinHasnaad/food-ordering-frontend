// OwnerDishes.tsx (NEW #10)
// "My menu" for ONE of my restaurants: every dish with its status, plus
// Add / Edit / Sold out / Remove. Shown inside a restaurant card on the Owner dashboard.
// GET    /api/owner/restaurants/{id}/dishes                        -> the list
// PATCH  /api/owner/restaurants/{id}/dishes/{dish_id}/availability -> sold out / back in stock (no re-approval)
// DELETE /api/owner/restaurants/{id}/dishes/{dish_id}              -> take it off the menu

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { allergenLabel, dishEmoji } from "../dishLabels"; // CHANGED (#46): + dishEmoji
import DishForm from "./DishForm";
import { statusBadge } from "./ownerTypes";
import type { OwnerDish } from "./ownerTypes";

function OwnerDishes({ restaurantId }: { restaurantId: number }) {
  const [dishes, setDishes] = useState<OwnerDish[]>([]);
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  // Which form is open: null = none, "new" = Add a dish, or the dish being edited
  const [editing, setEditing] = useState<OwnerDish | "new" | null>(null);

  // reloadCount: adding 1 to it makes the useEffect below run again = load the list again
  // (after a save or a remove). The loading itself happens inside the effect.
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount((count) => count + 1);

  useEffect(() => {
    async function load() {
      const result = await authFetch(
        `/api/owner/restaurants/${restaurantId}/dishes`,
      );
      setStatus(result.status);
      if (result.status.state === "success") {
        setDishes(result.data as OwnerDish[]);
      }
    }
    load();
  }, [restaurantId, reloadCount]);

  // Sold out <-> available. The dish stays live (Rule 11 on the backend).
  async function toggleAvailable(dish: OwnerDish) {
    const result = await authFetch(
      `/api/owner/restaurants/${restaurantId}/dishes/${dish.id}/availability`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_available: !dish.is_available }),
      },
    );
    setStatus(result.status);
    if (result.status.state === "success") reload();
  }

  async function remove(dish: OwnerDish) {
    // window.confirm = the browser's own "OK / Cancel" box
    if (!window.confirm(`Remove ${dish.name} from the menu?`)) return;
    const result = await authFetch(
      `/api/owner/restaurants/${restaurantId}/dishes/${dish.id}`,
      {
        method: "DELETE",
      },
    );
    setStatus(result.status);
    if (result.status.state === "success") reload();
  }

  // After a dish is saved: close the form and reload the list (it now shows "Waiting for approval")
  function handleSaved() {
    setEditing(null);
    reload();
  }

  return (
    <section className="owner-dishes">
      <div className="owner-dishes-head">
        <h3>Menu</h3>
        {editing === null && (
          <button
            type="button"
            className="owner-btn primary"
            onClick={() => setEditing("new")}
          >
            + Add a dish
          </button>
        )}
      </div>

      {/* The form for a new dish, at the top */}
      {editing === "new" && (
        <DishForm
          restaurantId={restaurantId}
          dish={null}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {status.state === "success" &&
        dishes.length === 0 &&
        editing === null && (
          <p className="muted">No dishes yet. Add your first one.</p>
        )}

      <ul className="owner-dish-list">
        {dishes.map((dish) =>
          // The dish being edited shows its form instead of its line
          editing !== null && editing !== "new" && editing.id === dish.id ? (
            <li key={dish.id}>
              <DishForm
                restaurantId={restaurantId}
                dish={dish}
                onSaved={handleSaved}
                onCancel={() => setEditing(null)}
              />
            </li>
          ) : (
            <li key={dish.id} className="owner-dish">
              {/* NEW (#46): the dish's picture, as customers will see it */}
              <span className="owner-dish-emoji">
                {dishEmoji(dish.name, dish.section, dish.emoji)}
              </span>
              <div className="owner-dish-info">
                <strong>{dish.name}</strong>{" "}
                <span className="muted">· {dish.section}</span>
                <div className="muted small">
                  £{dish.price.toFixed(2)} · {dish.prep_minutes} min ·{" "}
                  {dish.allergens.length > 0
                    ? `Contains: ${dish.allergens.map(allergenLabel).join(", ")}`
                    : "No listed allergens"}
                </div>
                {/* The admin's reason, so the owner knows what to fix */}
                {dish.status === "rejected" && dish.rejection_reason && (
                  <p className="owner-reason">
                    Reason: {dish.rejection_reason}
                  </p>
                )}
              </div>
              <div className="owner-dish-actions">
                <span className={statusBadge(dish.status).className}>
                  {statusBadge(dish.status).text}
                </span>
                {!dish.is_available && (
                  <span className="badge badge-grey">Sold out</span>
                )}
                <button
                  type="button"
                  className="owner-btn small"
                  onClick={() => toggleAvailable(dish)}
                >
                  {dish.is_available ? "Mark sold out" : "Back in stock"}
                </button>
                <button
                  type="button"
                  className="owner-btn small"
                  onClick={() => setEditing(dish)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="owner-btn small danger"
                  onClick={() => remove(dish)}
                >
                  Remove
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export default OwnerDishes;
