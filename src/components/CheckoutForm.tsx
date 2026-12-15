// CheckoutForm.tsx (frontend #7, backend #41 part 2)
// The Checkout page's form: delivery address, Stripe card box, price breakup and Pay.
// It sits INSIDE Stripe's <Elements> (see CheckoutPage.tsx), so it can use
// useStripe() and useElements().
//
// What happens when Pay is pressed:
// 1. Check the address boxes and the card box.
// 2. POST /api/orders: the backend saves a "pending" order and asks Stripe to get
//    ready for EXACTLY the order total. We get back a client secret.
// 3. stripe.confirmPayment: the card goes STRAIGHT to Stripe (never to our backend).
// 4. POST /api/orders/{id}/confirm-payment: the backend ASKS STRIPE whether it was paid.
//    Paid -> green "Order confirmed", cart emptied. Not paid -> red message, try again.

import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link } from "react-router-dom";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { useCart } from "../context/CartContext";
import type { CheckoutQuote, PlacedOrder } from "../types";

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

function CheckoutForm({ quote }: { quote: CheckoutQuote }) {
  const stripe = useStripe(); // null until Stripe.js has loaded
  const elements = useElements(); // the card box (and any other Stripe parts)
  const { emptyCart } = useCart();

  const [errors, setErrors] = useState<FormErrors>({});
  const [payStatus, setPayStatus] = useState<ApiStatus>({ state: "idle" });
  // The order saved by POST /api/orders. Kept, so "try again" after a declined
  // card pays the SAME order instead of making a new one.
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [paid, setPaid] = useState(false);

  const { cart, breakup } = quote; // shorter names for the parts we use a lot

  // Runs when Pay is pressed
  async function handlePay(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    if (stripe === null || elements === null) return; // Stripe.js not loaded yet

    // Step 1a: check the address boxes
    const data = new FormData(event.currentTarget);
    const found = findErrors(data);
    setErrors(found);
    if (Object.keys(found).length > 0) return; // a box is wrong: don't send

    setPayStatus({ state: "loading" });

    // Step 1b: Stripe checks the card box (e.g. "Your card number is incomplete")
    const cardCheck = await elements.submit();
    if (cardCheck.error) {
      setPayStatus({
        state: "failure",
        message: cardCheck.error.message ?? "Please check your card details",
      });
      return;
    }

    // Step 2: save the order (only the first time; a retry reuses it)
    let placed = order;
    if (placed === null) {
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
      if (result.status.state !== "success") {
        setPayStatus(result.status); // e.g. "Wrap Rapid is closed right now"
        return;
      }
      placed = result.data as PlacedOrder;
      setOrder(placed);
    }

    // Step 3: Stripe takes the card payment. redirect "if_required": stay on this
    // page for cards (a 3D Secure check opens as a pop-up box over the page).
    const payment = await stripe.confirmPayment({
      elements,
      clientSecret: placed.client_secret ?? "",
      redirect: "if_required",
      confirmParams: { return_url: window.location.href },
    });

    // Step 4: ask OUR backend, which asks Stripe. We never trust the browser alone.
    const confirm = await authFetch(
      `/api/orders/${placed.id}/confirm-payment`,
      {
        method: "POST",
      },
    );
    if (confirm.status.state === "success") {
      setPaid(true);
      setPayStatus({ state: "success" });
      // The backend has already emptied the cart; this also sets the navbar count to 0
      await emptyCart();
      return;
    }
    // Not paid: show Stripe's reason if it gave one (e.g. "Your card was declined.")
    setPayStatus({
      state: "failure",
      message: payment.error?.message
        ? `Payment failed, please try again. ${payment.error.message}`
        : "Payment failed, please try again.",
    });
  }

  // After a good payment: only the confirmation is shown
  if (paid && order !== null) {
    return (
      <section className="checkout-card">
        <p className="form-message success">
          ✓ Order confirmed! {order.order_number} from {order.restaurant_name},{" "}
          {toPounds(order.breakup.total)} paid.
        </p>
        <Link to="/">← Back to restaurants</Link>
      </section>
    );
  }

  return (
    // One <form> around both columns, so the Pay button on the right submits it
    <form className="checkout-page" onSubmit={handlePay} noValidate>
      {/* LEFT: delivery address and payment */}
      <div className="checkout-left">
        <section className="checkout-card">
          <h2>1. Delivery address</h2>
          {/* readOnly once the order is saved: a retry pays that same order */}
          <div className="checkout-grid">
            <label>
              Postcode
              <input
                className="input"
                name="postcode"
                defaultValue={quote.postcode ?? ""}
                readOnly={order !== null}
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
                readOnly={order !== null}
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
                readOnly={order !== null}
              />
            </label>
            <label>
              Mobile (UK)
              <input
                className="input"
                name="phone"
                defaultValue={quote.phone ?? ""}
                readOnly={order !== null}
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
          {/* Stripe's card box. It runs on Stripe's own page inside ours (an iframe),
              so the card number never touches our code or our backend. */}
          <PaymentElement />
          <p className="muted small">
            Test card: 4242 4242 4242 4242, any future date, any 3 digits.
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

        {payStatus.state === "failure" && (
          <p className="form-message error">{payStatus.message}</p>
        )}

        {/* Switched off until Stripe has loaded, and while paying (so it can't be sent twice) */}
        <button
          type="submit"
          className="btn-pay"
          disabled={stripe === null || payStatus.state === "loading"}
        >
          {payStatus.state === "loading"
            ? "Paying..."
            : `🔒 Pay ${toPounds(breakup.total)}`}
        </button>
        <p className="muted small center">
          Your card details go straight to Stripe. SnackTrack never sees them.
        </p>
      </aside>
    </form>
  );
}

export default CheckoutForm;
