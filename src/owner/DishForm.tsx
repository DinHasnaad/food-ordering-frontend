// DishForm.tsx (NEW #10)
// The form to ADD a dish to one of my restaurants, or EDIT one (dish = the one being edited).
// Sends POST /api/owner/restaurants/{id}/dishes (add) or PUT .../dishes/{dish_id} (edit).
// The backend puts the dish to "pending" either way, until the admin approves it.
// NEW (#46): the owner picks the dish's picture from a grid of food emojis (DISH_EMOJIS).

import { useState } from "react";
import type { SubmitEvent } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { allergenLabel, dishEmoji } from "../dishLabels"; // "cereals containing gluten" -> "gluten"
import {
  DISH_EMOJIS, // NEW (#46)
  DIET_TYPES,
  HALAL_STATUSES,
  MAX_PREP_MINUTES,
  SECTIONS,
  UK_ALLERGENS,
} from "./ownerTypes";
import type { OwnerDish } from "./ownerTypes";

type Props = {
  restaurantId: number;
  dish: OwnerDish | null; // null = adding a new dish
  onSaved: () => void; // CALLBACK: the list reloads
  onCancel: () => void;
};

function DishForm({ restaurantId, dish, onSaved, onCancel }: Props) {
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [error, setError] = useState("");
  // NEW (#46): the picked emoji. A new dish starts with none; an old dish with no
  // emoji yet starts with the one the menu guesses from its name.
  const [emoji, setEmoji] = useState<string>(
    dish === null ? "" : dishEmoji(dish.name, dish.section, dish.emoji),
  );

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    // Same rules as the backend's DishIn, so mistakes show straight away
    const price = Number(data.get("price"));
    const prep = Number(data.get("prep_minutes"));
    if (String(data.get("name")).trim().length < 2) {
      setError("Please enter the dish name");
      return;
    }
    if (!(price > 0)) {
      setError("Price must be more than £0");
      return;
    }
    if (!Number.isInteger(prep) || prep < 1 || prep > MAX_PREP_MINUTES) {
      setError(`Prep time must be 1 to ${MAX_PREP_MINUTES} minutes`);
      return;
    }
    // NEW (#46): every dish needs a picture
    if (!DISH_EMOJIS.includes(emoji)) {
      setError("Please pick a picture for the dish");
      return;
    }
    setError("");

    setStatus({ state: "loading" });
    const description = String(data.get("description")).trim();
    const path = `/api/owner/restaurants/${restaurantId}/dishes`;
    const result = await authFetch(
      dish === null ? path : `${path}/${dish.id}`,
      {
        method: dish === null ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name")).trim(),
          description: description === "" ? null : description,
          section: String(data.get("section")),
          price: price.toFixed(2), // "8.50": exact money, sent as text
          diet_type: String(data.get("diet_type")),
          halal_status: String(data.get("halal_status")),
          prep_minutes: prep,
          is_available: data.get("is_available") === "on", // a ticked box sends "on"
          // getAll = every ticked allergen box with name="allergens"
          allergens: data.getAll("allergens").map(String),
          emoji: emoji, // NEW (#46)
        }),
      },
    );
    setStatus(result.status);
    if (result.status.state === "success") {
      onSaved();
    }
  }

  return (
    <form className="owner-form" onSubmit={handleSave} noValidate>
      <h3>{dish === null ? "Add a dish" : `Edit ${dish.name}`}</h3>
      {dish !== null && (
        <p className="muted">
          Saving changes sends the dish back to our team for approval.
        </p>
      )}

      <div className="owner-row">
        <label>
          Dish name
          <input className="input" name="name" defaultValue={dish?.name} />
        </label>
        <label>
          Section
          <select
            className="input"
            name="section"
            defaultValue={dish?.section ?? "Mains"}
          >
            {SECTIONS.map((section) => (
              <option key={section}>{section}</option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Description (optional)
        <input
          className="input"
          name="description"
          defaultValue={dish?.description ?? ""}
        />
      </label>

      <div className="owner-row">
        <label>
          Price (£)
          <input
            className="input"
            name="price"
            type="number"
            min="0.01"
            step="0.01"
            defaultValue={dish?.price.toFixed(2)}
          />
        </label>
        <label>
          Prep time (minutes, 1 to {MAX_PREP_MINUTES})
          <input
            className="input"
            name="prep_minutes"
            type="number"
            min="1"
            max={MAX_PREP_MINUTES}
            defaultValue={dish?.prep_minutes ?? 5}
          />
        </label>
      </div>

      <div className="owner-row">
        <label>
          Diet
          <select
            className="input"
            name="diet_type"
            defaultValue={dish?.diet_type ?? "non_veg"}
          >
            {DIET_TYPES.map((diet) => (
              <option key={diet.value} value={diet.value}>
                {diet.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Halal
          <select
            className="input"
            name="halal_status"
            defaultValue={dish?.halal_status ?? "halal"}
          >
            {HALAL_STATUSES.map((halal) => (
              <option key={halal.value} value={halal.value}>
                {halal.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* NEW (#46): the dish picture. Each emoji is a button; the picked one gets a red ring.
          aria-pressed tells screen readers which one is picked. */}
      <fieldset>
        <legend>
          Picture {emoji && <span className="owner-emoji-now">{emoji}</span>}
        </legend>
        <div className="owner-emojis">
          {DISH_EMOJIS.map((choice) => (
            <button
              key={choice}
              type="button"
              className={
                choice === emoji ? "owner-emoji picked" : "owner-emoji"
              }
              aria-pressed={choice === emoji}
              onClick={() => {
                setEmoji(choice);
                setError(""); // clears "Please pick a picture" straight away
              }}
            >
              {choice}
            </button>
          ))}
        </div>
      </fieldset>

      {/* The 14 UK allergens as tick boxes. Customers filter on these, so they must be right. */}
      <fieldset className="owner-allergens">
        <legend>Contains (tick every allergen in this dish)</legend>
        {UK_ALLERGENS.map((name) => (
          <label key={name} className="owner-tick">
            <input
              type="checkbox"
              name="allergens"
              value={name}
              defaultChecked={dish?.allergens.includes(name)}
            />
            {allergenLabel(name)}
          </label>
        ))}
      </fieldset>

      <label className="owner-tick">
        <input
          type="checkbox"
          name="is_available"
          defaultChecked={dish?.is_available ?? true}
        />
        Available to order now
      </label>

      {error && <p className="form-message error">{error}</p>}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}

      <div className="owner-buttons">
        <button type="button" className="owner-btn" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="submit"
          className="owner-btn primary"
          disabled={status.state === "loading"}
        >
          {status.state === "loading" ? "Saving..." : "Send for approval"}
        </button>
      </div>
    </form>
  );
}

export default DishForm;
