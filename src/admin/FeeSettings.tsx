// FeeSettings.tsx (NEW #11, backend #48)
// The "Platform fees" box at the top of the admin page:
// markup %, delivery fee, and the surcharge (amount, name, on/off), with Save.
// GET /api/admin/settings loads them; PUT /api/admin/settings saves them.
// Checkout uses the new values from the next order; orders already placed keep theirs.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { MAX_FEE_POUNDS, MAX_MARKUP_PERCENT } from "./adminTypes";
import type { FeeSettings as Settings } from "./adminTypes";

// The same checks as the backend's SettingsIn, so mistakes show before anything is sent.
// Gives back the first problem, or "" when everything is fine.
function findError(settings: Settings): string {
  const { service_fee_percent, delivery_fee, surcharge_amount } = settings;
  if (
    Number.isNaN(service_fee_percent) ||
    service_fee_percent < 0 ||
    service_fee_percent > MAX_MARKUP_PERCENT
  ) {
    return `Markup must be between 0 and ${MAX_MARKUP_PERCENT}%`;
  }
  if (
    Number.isNaN(delivery_fee) ||
    delivery_fee < 0 ||
    delivery_fee > MAX_FEE_POUNDS
  ) {
    return `Delivery fee must be between £0 and £${MAX_FEE_POUNDS}`;
  }
  if (
    Number.isNaN(surcharge_amount) ||
    surcharge_amount < 0 ||
    surcharge_amount > MAX_FEE_POUNDS
  ) {
    return `Surcharge must be between £0 and £${MAX_FEE_POUNDS}`;
  }
  if (settings.surcharge_label.trim().length < 3) {
    return "Please give the surcharge a name, e.g. Rain surcharge";
  }
  return "";
}

function FeeSettings() {
  const [saved, setSaved] = useState<Settings | null>(null); // null = still loading
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [message, setMessage] = useState(""); // green line after a good save
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/admin/settings");
      setStatus(result.status);
      if (result.status.state === "success") {
        setSaved(result.data as Settings);
      }
    }
    load();
  }, []);

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const settings: Settings = {
      service_fee_percent: Number(data.get("service_fee_percent")),
      delivery_fee: Number(data.get("delivery_fee")),
      surcharge_on: data.get("surcharge_on") === "on", // a ticked box sends "on"
      surcharge_amount: Number(data.get("surcharge_amount")),
      surcharge_label: String(data.get("surcharge_label")).trim(),
    };
    setMessage("");
    const problem = findError(settings);
    setError(problem);
    if (problem) return;

    setStatus({ state: "loading" });
    const result = await authFetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setStatus(result.status); // e.g. 422 if the backend refuses a value
    if (result.status.state === "success") {
      setSaved(result.data as Settings);
      setMessage("✓ Saved. New orders use these fees from now on.");
    }
  }

  if (saved === null) {
    return status.state === "failure" ? (
      <p className="form-message error">{status.message}</p>
    ) : (
      <p className="muted">Loading the fees...</p>
    );
  }

  return (
    <form className="owner-form fee-settings" onSubmit={handleSave} noValidate>
      <h2>Platform fees</h2>
      <p className="muted">
        Added to every order at checkout. Orders already placed keep the fees
        they were charged.
      </p>

      <div className="owner-row">
        <label>
          Markup (service fee %, 0 to {MAX_MARKUP_PERCENT})
          <input
            className="input"
            name="service_fee_percent"
            type="number"
            min="0"
            max={MAX_MARKUP_PERCENT}
            step="0.01"
            defaultValue={saved.service_fee_percent}
          />
        </label>
        <label>
          Delivery fee (£, every restaurant)
          <input
            className="input"
            name="delivery_fee"
            type="number"
            min="0"
            step="0.01"
            defaultValue={saved.delivery_fee.toFixed(2)}
          />
        </label>
      </div>

      <div className="owner-row">
        <label>
          Surcharge name
          <input
            className="input"
            name="surcharge_label"
            defaultValue={saved.surcharge_label}
          />
        </label>
        <label>
          Surcharge (£)
          <input
            className="input"
            name="surcharge_amount"
            type="number"
            min="0"
            step="0.01"
            defaultValue={saved.surcharge_amount.toFixed(2)}
          />
        </label>
      </div>

      {/* The on/off switch: a tick box styled as a switch in AdminPage.css */}
      <label className="owner-tick fee-switch">
        <input
          type="checkbox"
          name="surcharge_on"
          defaultChecked={saved.surcharge_on}
        />
        Add the surcharge to every order now (e.g. when it rains)
      </label>

      {error && <p className="form-message error">{error}</p>}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {message && <p className="form-message success">{message}</p>}

      <div className="owner-buttons">
        <button
          type="submit"
          className="owner-btn primary"
          disabled={status.state === "loading"}
        >
          {status.state === "loading" ? "Saving..." : "Save fees"}
        </button>
      </div>
    </form>
  );
}

export default FeeSettings;
