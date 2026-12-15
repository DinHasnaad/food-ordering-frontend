// CheckoutPage.tsx (frontend #7, backend #41) - screenshot 05 style.
// This file LOADS the checkout data and sets up Stripe. The form itself
// (address, card box, Pay button) is in components/CheckoutForm.tsx.
// 1. Loads GET /api/checkout: the cart, the price breakup and my saved address and phone.
// 2. Wraps the form in Stripe's <Elements>, so the card box and Pay can use Stripe.
// Uses authFetch (like the Profile page) because these calls need the login token.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { CheckoutQuote } from "../types";
import { stripePromise } from "../stripe";
import CheckoutForm from "../components/CheckoutForm";

import "./CheckoutPage.css";

function CheckoutPage() {
  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);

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

  return (
    <main className="page">
      <h1>Checkout</h1>
      {/* <Elements> = Stripe's "provider" (like our CartProvider): every Stripe part
          inside it (the card box, useStripe, useElements) shares one Stripe setup.
          mode "payment" + amount: show the card box BEFORE the order exists.
          Stripe counts money in pennies, so £13.02 -> 1302. */}
      <Elements
        stripe={stripePromise}
        options={{
          mode: "payment",
          amount: Math.round(quote.breakup.total * 100),
          currency: "gbp",
        }}
      >
        <CheckoutForm quote={quote} />
      </Elements>
    </main>
  );
}

export default CheckoutPage;
