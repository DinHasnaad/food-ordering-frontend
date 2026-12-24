// RestaurantForm.tsx (NEW #10)
// The form to ADD a restaurant, or EDIT one of mine (restaurant = the one being edited).
// Sends POST /api/owner/restaurants (add) or PUT /api/owner/restaurants/{id} (edit)
// with authFetch, which adds the login token and the CSRF token.
// The backend puts the restaurant to "pending" either way, until the admin approves it.

import { useState } from "react";
import type { SubmitEvent } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { DAYS } from "./ownerTypes";
import type { OwnerRestaurant } from "./ownerTypes";

type Props = {
  restaurant: OwnerRestaurant | null; // null = adding a new one
  onSaved: (saved: OwnerRestaurant) => void; // CALLBACK: the page reloads its list
  onCancel: () => void;
};

// "11:00-22:00" -> ["11:00", "22:00"]; a closed day (no hours) -> ["", ""]
function splitHours(hours: string | undefined): [string, string] {
  if (!hours) return ["", ""];
  const [open, close] = hours.split("-");
  return [open, close];
}

function RestaurantForm({ restaurant, onSaved, onCancel }: Props) {
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [error, setError] = useState(""); // a mistake found in the browser, before sending

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    // Opening hours: each day has an "open" and a "close" time box.
    // Both filled = open that day, e.g. "11:00-22:00". Both empty = closed (left out).
    const openingHours: Record<string, string> = {};
    for (const day of DAYS) {
      const open = String(data.get(`${day.key}_open`));
      const close = String(data.get(`${day.key}_close`));
      if (open && close) {
        openingHours[day.key] = `${open}-${close}`;
      } else if (open || close) {
        setError(
          `${day.label}: fill in both times, or leave both empty for closed`,
        );
        return;
      }
    }
    if (Object.keys(openingHours).length === 0) {
      setError("Open on at least one day");
      return;
    }
    setError("");

    setStatus({ state: "loading" });
    const description = String(data.get("description")).trim();
    const result = await authFetch(
      restaurant === null
        ? "/api/owner/restaurants"
        : `/api/owner/restaurants/${restaurant.id}`,
      {
        method: restaurant === null ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        // Same field names as the backend's RestaurantIn
        body: JSON.stringify({
          name: String(data.get("name")).trim(),
          cuisine: String(data.get("cuisine")).trim(),
          description: description === "" ? null : description,
          address_line: String(data.get("address_line")).trim(),
          postcode: String(data.get("postcode")).trim(),
          opening_hours: openingHours,
          delivery_radius_miles: Number(data.get("delivery_radius_miles")),
        }),
      },
    );
    setStatus(result.status); // e.g. "We couldn't find that postcode" from the backend
    if (result.status.state === "success") {
      onSaved(result.data as OwnerRestaurant);
    }
  }

  return (
    <form className="owner-form" onSubmit={handleSave} noValidate>
      <h2>
        {restaurant === null ? "Add a restaurant" : `Edit ${restaurant.name}`}
      </h2>
      {restaurant !== null && (
        <p className="muted">
          Saving changes sends the restaurant back to our team for approval.
        </p>
      )}

      <div className="owner-row">
        <label>
          Name
          <input
            className="input"
            name="name"
            defaultValue={restaurant?.name}
            required
          />
        </label>
        <label>
          Cuisine
          <input
            className="input"
            name="cuisine"
            placeholder="e.g. Wraps"
            defaultValue={restaurant?.cuisine}
          />
        </label>
      </div>

      <label>
        Description (optional)
        <input
          className="input"
          name="description"
          defaultValue={restaurant?.description ?? ""}
        />
      </label>

      <div className="owner-row">
        <label>
          Address
          <input
            className="input"
            name="address_line"
            defaultValue={restaurant?.address_line}
          />
        </label>
        <label>
          Postcode
          <input
            className="input"
            name="postcode"
            defaultValue={restaurant?.postcode}
          />
        </label>
      </div>

      <label>
        Delivers up to (miles)
        <input
          className="input"
          name="delivery_radius_miles"
          type="number"
          min="0.5"
          max="10"
          step="0.5"
          defaultValue={restaurant?.delivery_radius_miles ?? 2}
        />
      </label>

      {/* One line per day: open time and close time. Empty = closed that day. */}
      <fieldset className="owner-hours">
        <legend>Opening hours (leave a day empty if closed)</legend>
        {DAYS.map((day) => {
          const [open, close] = splitHours(restaurant?.opening_hours[day.key]);
          return (
            <div key={day.key} className="owner-hours-row">
              <span>{day.label}</span>
              <input
                className="input"
                type="time"
                name={`${day.key}_open`}
                defaultValue={open}
              />
              <span className="muted">to</span>
              <input
                className="input"
                type="time"
                name={`${day.key}_close`}
                defaultValue={close}
              />
            </div>
          );
        })}
      </fieldset>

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

export default RestaurantForm;
