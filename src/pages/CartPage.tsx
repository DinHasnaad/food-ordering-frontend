// CartPage.tsx (#6)
// The cart (screenshot 04 style): the dishes on the left, the order summary on the right.
// The cart itself comes from CartContext, so this page doesn't load anything itself.
// Only logged-in customers get here (RequireLogin in App.tsx).

import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

import "./CartPage.css";

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

function CartPage() {
  const { cart, changeQuantity } = useCart();
  const [error, setError] = useState(""); // shown if a change fails

  // - / + / Remove all call this. 0 removes the line (backend Rule 6).
  async function setQuantity(lineId: number, quantity: number) {
    setError("");
    const status = await changeQuantity(lineId, quantity);
    if (status.state === "failure") {
      setError(status.message);
    }
  }

  // Still loading the cart from the backend
  if (cart === null) {
    return (
      <main className="page">
        <p className="muted">Loading your cart...</p>
      </main>
    );
  }

  // Empty cart: a message and a way back to the restaurants
  if (cart.lines.length === 0) {
    return (
      <main className="page cart-empty">
        <h1>Your cart is empty</h1>
        <p className="muted">
          Hungry? Every dish is ready in 10 minutes or less.
        </p>
        <Link to="/" className="btn-checkout">
          ⚡ Find a restaurant
        </Link>
      </main>
    );
  }

  return (
    <main className="page cart-page">
      {/* LEFT: the dishes */}
      <section>
        <div className="cart-heading">
          <h1>Your cart · {cart.restaurant_name}</h1>
          <span className="muted">One restaurant per order</span>
        </div>

        {error && <p className="form-message error">{error}</p>}

        <div className="cart-lines">
          {cart.lines.map((line) => (
            <div key={line.id} className="cart-line">
              {/* Photo, or the bolt as a placeholder */}
              <div className="cart-photo">
                {line.photo_url ? (
                  <img src={line.photo_url} alt={line.name} />
                ) : (
                  "⚡"
                )}
              </div>

              <div className="cart-name">
                <h3>{line.name}</h3>
                {/* e.g. "Large · £5.49 each"; dishes with one size show just the price */}
                <p className="muted">
                  {line.size_name && `${line.size_name} · `}
                  {toPounds(line.unit_price)} each
                </p>
                {/* Remove = set the quantity to 0 */}
                <button
                  className="link-button"
                  onClick={() => setQuantity(line.id, 0)}
                >
                  Remove
                </button>
              </div>

              {/* - 2 + buttons. "-" on 1 removes the line. "+" stops at 20 (backend limit). */}
              <div className="qty">
                <button onClick={() => setQuantity(line.id, line.quantity - 1)}>
                  −
                </button>
                <span>{line.quantity}</span>
                <button
                  onClick={() => setQuantity(line.id, line.quantity + 1)}
                  disabled={line.quantity >= 20}
                >
                  +
                </button>
              </div>

              <strong className="line-total">
                {toPounds(line.line_total)}
              </strong>
            </div>
          ))}
        </div>
      </section>

      {/* RIGHT: the order summary */}
      <aside className="cart-summary">
        <h2>Order summary</h2>
        <div className="summary-row">
          <span>Items ({cart.item_count})</span>
          <strong>{toPounds(cart.total)}</strong>
        </div>
        <p className="muted">
          Service fee, delivery fee and any weather surcharge are shown on the
          next page.
        </p>
        {/* Checkout page comes next (frontend #7) */}
        <Link to="/checkout" className="btn-checkout">
          Go to checkout →
        </Link>
        <Link
          to={`/restaurants/${cart.restaurant_id}`}
          className="keep-browsing"
        >
          ← Keep browsing {cart.restaurant_name}
        </Link>
      </aside>
    </main>
  );
}

export default CartPage;
