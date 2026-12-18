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
//    Paid -> cart emptied, go to the order's page (green "Order confirmed" + countdown).
//    Not paid -> red message, try again.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { useCart } from "../context/CartContext";
import type { CheckoutQuote, DeliveryEstimate, PlacedOrder } from "../types";
import { loadLocation } from "../location";
import { toClock } from "../orderStatus";

// NEW (#72): a UK postcode looks like "NW1 8AH" or "IG14SF" (letters, numbers, then number + 2 letters)
const POSTCODE_PATTERN = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$/i;

// NEW (#72): "nw1 8ah" and "NW18AH" are the same postcode, so compare without spaces, in capitals
function samePostcode(first: string, second: string): boolean {
  const tidy = (text: string) => text.replace(/\s/g, "").toUpperCase();
  return tidy(first) === tidy(second);
}

// NEW (#72): which address do we put in the boxes at the start?
// The customer picked a postcode on the Home page, and the restaurants they saw are near THAT
// postcode, so we deliver there. The street and town from the profile are only used if the
// profile is for the same postcode; otherwise those boxes start empty for them to fill in.
// If the Home page has no postcode (e.g. "your location"), we use the profile as before.
// NEW (#71, #23): if Home has an EXACT address (door number, street, town, postcode),
// use it as it is (Rule D): it's the address shown top right, so checkout matches it.
function startAddress(quote: CheckoutQuote) {
  const saved = loadLocation();
  if (saved?.address_line && saved.postcode) {
    return {
      postcode: saved.postcode,
      address_line: saved.address_line,
      city: saved.city ?? "",
    }; // Rule D: the exact address from Home
  }
  const homeLabel = saved?.label ?? "";
  const profile = {
    postcode: quote.postcode ?? "",
    address_line: quote.address_line ?? "",
    city: quote.city ?? "",
  };
  if (!POSTCODE_PATTERN.test(homeLabel.trim())) return profile; // Rule A: no postcode on Home
  if (samePostcode(homeLabel, profile.postcode)) return profile; // Rule B: same place as the profile
  return {
    postcode: homeLabel.trim().toUpperCase(),
    address_line: "",
    city: "",
  }; // Rule C: somewhere else
}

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

// NEW (#7): the estimate from the backend + the clock time it means if paid now
type ShownEstimate = DeliveryEstimate & { arrivesAt: string };

// NEW (#7): asks GET /api/checkout/estimate for a postcode.
// Returns null if the box doesn't hold a postcode yet, or the call fails.
async function fetchEstimate(postcode: string): Promise<ShownEstimate | null> {
  if (!POSTCODE_PATTERN.test(postcode.trim())) return null;
  const result = await authFetch(
    `/api/checkout/estimate?postcode=${encodeURIComponent(postcode.trim())}`,
  );
  if (result.status.state !== "success") return null;
  const estimate = result.data as DeliveryEstimate;
  // e.g. now + 24 min -> "12:47"
  const arrives = new Date(Date.now() + estimate.minutes * 60 * 1000);
  return { ...estimate, arrivesAt: toClock(arrives.toISOString()) };
}

function CheckoutForm({ quote }: { quote: CheckoutQuote }) {
  const stripe = useStripe(); // null until Stripe.js has loaded
  const elements = useElements(); // the card box (and any other Stripe parts)
  const { emptyCart } = useCart();
  const navigate = useNavigate(); // NEW (#33): to go to the order page after paying

  const [errors, setErrors] = useState<FormErrors>({});
  const [payStatus, setPayStatus] = useState<ApiStatus>({ state: "idle" });
  // The order saved by POST /api/orders. Kept, so "try again" after a declined
  // card pays the SAME order instead of making a new one.
  const [order, setOrder] = useState<PlacedOrder | null>(null);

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
      setPayStatus({ state: "success" });
      // The backend has already emptied the cart; this also sets the navbar count to 0
      await emptyCart();
      // NEW (#33, #54): go to the order's page, which shows "Order confirmed" + the countdown.
      // replace: true = the Back button skips the checkout (it can't be paid twice anyway)
      navigate(`/orders/${placed.id}`, {
        replace: true,
        state: { justPaid: true },
      });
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

  // NEW (#72): the address the boxes start with (see startAddress above)
  const start = startAddress(quote);

  // NEW (#7): "Arrives at about 12:47 (24 min)" BEFORE paying (screenshot 05).
  // The backend works it out the same way as the countdown after paying, for the postcode
  // in the Postcode box. null = not known (no postcode yet, or the call failed).
  const [estimate, setEstimate] = useState<ShownEstimate | null>(null);

  // Once when the form opens, for the postcode the boxes start with.
  // (.then: the answer is saved when it comes back, not straight away inside the effect)
  useEffect(() => {
    fetchEstimate(start.postcode).then(setEstimate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
                defaultValue={start.postcode}
                readOnly={order !== null}
                // NEW (#7): a changed postcode can change the ride time, so ask again
                onBlur={(event) =>
                  fetchEstimate(event.target.value).then(setEstimate)
                }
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
                defaultValue={start.address_line}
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
                defaultValue={start.city}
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
            Filled in from the postcode you chose and your profile. Changes here
            are only for this order.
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
          {/* NEW (#7): the distance too, when we know it, e.g. "Delivery fee (0.8 mi)" */}
          <span>
            Delivery fee{estimate?.miles != null && ` (${estimate.miles} mi)`}
          </span>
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

        {/* NEW (#7): estimated arrival before paying (amber box, screenshot 05).
            Red instead if the restaurant doesn't deliver to that postcode (Rule 16). */}
        {estimate !== null && !estimate.delivers && (
          <p className="form-message error">
            {cart.restaurant_name} doesn't deliver to this postcode. Please
            choose a restaurant near you.
          </p>
        )}
        {estimate !== null && estimate.delivers && (
          <div className="arrives-box">
            <strong>
              ⚡ Arrives at about {estimate.arrivesAt} ({estimate.minutes} min)
            </strong>
            <span>Clock starts the moment payment goes through</span>
          </div>
        )}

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
