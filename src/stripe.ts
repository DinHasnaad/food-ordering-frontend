// stripe.ts (#41 part 2)
// Loads Stripe.js ONCE for the whole app, using the TEST publishable key from .env.
// The publishable key (pk_test_...) is safe to have in the browser: it can only
// start payments, never see or move money. The SECRET key stays on the backend.

import { loadStripe } from "@stripe/stripe-js";

// A Promise: Stripe.js downloads in the background; <Elements> waits for it
export const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
);
