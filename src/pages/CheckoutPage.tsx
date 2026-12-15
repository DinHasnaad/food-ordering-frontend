// CheckoutPage.tsx (frontend #7, backend #41) - screenshot 05 style.
// 1. Loads GET /api/checkout: the cart, the price breakup and my saved address and phone.
// 2. I check or change the delivery details and press Place order.
// 3. Sends POST /api/orders. The backend saves the order and its lines in ONE transaction.
// Card payment (Stripe TEST MODE) comes in part 2, so for now the order stays "pending".
// Uses authFetch (like the Profile page) because these calls need the login token.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { CheckoutQuote, PlacedOrder } from "../types";

import "./CheckoutPage.css";

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

// One optional message per box
type FormErrors = {
  postcode?: string;
  address?: string;
  phone?: string;
};

// Same rules as the backend's DeliveryDetails, so mistakes show straight away
function findErrors(data: FormData): FormErrors {
  const found: FormErrors = {};
  if (String(data.get("postcode")).trim().length < 5) {
    found.postcode = "Please enter your postcode";
  }
  if (String(data.get("address_line")).trim().length < 3) {
    found.address = "Please enter your house number and street";
  }
  if (!/^07\d{9}$/.test(String(data.get("phone")).replace(/\s/g, ""))) {
    found.phone = "UK mobile: 11 digits starting 07";
  }
  return found;
}

function CheckoutPage() {
  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [placeStatus, setPlaceStatus] = useState<ApiStatus>({ state: "idle" });
  const [order, setOrder] = useState<PlacedOrder | null>(null);

  // Load the checkout data once, when the page opens
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/checkout");
      setLoadStatus(result.status); // e.g. failure "Your cart is empty"
      if (result.status.state === "success") {
        setQuote(result.data as CheckoutQuote);
      }
    }
    load();
  }, []);

  // Runs when Place order is pressed
  async function handlePlaceOrder(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    const data = new FormData(event.currentTarget);

    const found = findErrors(data);
    setErrors(found);
    if (Object.keys(found).length > 0) return; // a box is wrong: don't send

    setPlaceStatus({ state: "loading" });
    const city = String(data.get("city")).trim();
    const result = await authFetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Same field names as the backend's DeliveryDetails schema
      body: JSON.stringify({
        postcode: String(data.get("postcode")).trim(),
        address_line: String(data.get("address_line")).trim(),
        city: city === "" ? null : city,
        phone: String(data.get("phone")).replace(/\s/g, ""), // "07700 900123" -> "07700900123"
      }),
    });
    setPlaceStatus(result.status);
    if (result.status.state === "success") {
      setOrder(result.data as PlacedOrder);
    }
  }

  if (loadStatus.state === "loading") {
    return (
      <main className="page">
        <p className="muted">Loading checkout...</p>
      </main>
    );
  }
  // e.g. "Your cart is empty" or "Wrap Rapid is closed right now"
  if (loadStatus.state === "failure" || quote === null) {
    return (
      <main className="page">
        <p className="form-message error">
          {loadStatus.state === "failure"
            ? loadStatus.message
            : "Something went wrong."}
        </p>
        <Link to="/cart">← Back to your cart</Link>
      </main>
    );
  }

  const { cart, breakup } = quote; // shorter names for the parts we use a lot

  return (
    <main className="page">
      <h1>Checkout</h1>

      {/* After Place order: the order number. Payment comes in part 2. */}
      {order && (
        <p className="form-message success">
          ✓ Order {order.order_number} saved for {order.restaurant_name} (
          {toPounds(order.breakup.total)}). Card payment comes next.
        </p>
      )}

      {/* One <form> around both columns, so the Place order button on the right submits it */}
      <form className="checkout-page" onSubmit={handlePlaceOrder} noValidate>
        {/* LEFT: delivery address and payment */}
        <div className="checkout-left">
          <section className="checkout-card">
            <h2>1. Delivery address</h2>
            <div className="checkout-grid">
              <label>
                Postcode
                <input
                  className="input"
                  name="postcode"
                  defaultValue={quote.postcode ?? ""}
                />
                {errors.postcode && (
                  <span className="field-error">{errors.postcode}</span>
                )}
              </label>
              <label>
                House number and street
                <input
                  className="input"
                  name="address_line"
                  defaultValue={quote.address_line ?? ""}
                />
                {errors.address && (
                  <span className="field-error">{errors.address}</span>
                )}
              </label>
              <label>
                Town
                <input
                  className="input"
                  name="city"
                  defaultValue={quote.city ?? ""}
                />
              </label>
              <label>
                Mobile (UK)
                <input
                  className="input"
                  name="phone"
                  defaultValue={quote.phone ?? ""}
                />
                {errors.phone && (
                  <span className="field-error">{errors.phone}</span>
                )}
              </label>
            </div>
            <p className="muted small">
              Filled in from your profile. Changes here are only for this order.
            </p>
          </section>

          <section className="checkout-card">
            <div className="checkout-card-head">
              <h2>2. Pay by card</h2>
              <span className="test-mode">
                TEST MODE · no real money is taken
              </span>
            </div>
            <p className="muted">
              Card payment (Stripe test mode) is added in the next step.
            </p>
            <p className="no-cash">
              Card payment only. SnackTrack does not offer cash on delivery.
            </p>
          </section>
        </div>

        {/* RIGHT: the order and its price breakup */}
        <aside className="checkout-card checkout-summary">
          <div className="checkout-card-head">
            <h2>Your order</h2>
            <span className="muted">{cart.restaurant_name}</span>
          </div>

          {cart.lines.map((line) => (
            <div key={line.id} className="summary-line">
              <span>
                {line.quantity} × {line.name}
                {line.size_name && ` (${line.size_name})`}
              </span>
              <span>{toPounds(line.line_total)}</span>
            </div>
          ))}

          <h3>Price breakup</h3>
          <div className="summary-line">
            <span>Items</span>
            <span>{toPounds(breakup.items_subtotal)}</span>
          </div>
          <div className="summary-line">
            <span>Service fee ({breakup.service_fee_percent}%)</span>
            <span>{toPounds(breakup.service_fee)}</span>
          </div>
          <div className="summary-line">
            <span>Delivery fee</span>
            <span>{toPounds(breakup.delivery_fee)}</span>
          </div>
          {/* Only when the admin has switched the surcharge on */}
          {breakup.surcharge > 0 && (
            <div className="summary-line">
              <span>🌧 {breakup.surcharge_label}</span>
              <span>{toPounds(breakup.surcharge)}</span>
            </div>
          )}

          <div className="summary-total">
            <span>Total</span>
            <span>{toPounds(breakup.total)}</span>
          </div>

          {placeStatus.state === "failure" && (
            <p className="form-message error">{placeStatus.message}</p>
          )}

          {/* Switched off while sending, and after the order is saved (so it can't be sent twice) */}
          <button
            type="submit"
            className="btn-pay"
            disabled={placeStatus.state === "loading" || order !== null}
          >
            {placeStatus.state === "loading"
              ? "Placing order..."
              : `🔒 Place order ${toPounds(breakup.total)}`}
          </button>
          <p className="muted small center">
            Your order and all its items are saved together in one step: either
            everything is saved or nothing is.
          </p>
        </aside>
      </form>
    </main>
  );
}

export default CheckoutPage;
