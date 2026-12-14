// CartContext.tsx (#6)
// Holds the logged-in customer's cart for the WHOLE app, like AuthContext does for the login.
// The Navbar (item count), DishCard (Add button) and CartPage all use useCart(),
// so nothing has to pass the cart down from page to page (no prop drilling).
// The real cart lives in the database (backend #15); this just keeps a copy to show.

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { useAuth } from "./AuthContext";
import type { Cart } from "../types";

// What every component can read or call
type CartContextValue = {
  cart: Cart | null; // null = logged out (no cart to show)
  addItem: (menuItemId: number, sizeId: number | null) => Promise<ApiStatus>;
  changeQuantity: (lineId: number, quantity: number) => Promise<ApiStatus>;
  emptyCart: () => Promise<ApiStatus>;
};

const CartContext = createContext<CartContextValue | null>(null);

// sessionStorage key for "a guest pressed Add, add it once they've logged in".
// sessionStorage (not localStorage) = forgotten when the browser tab is closed.
const PENDING_ADD = "pendingAdd";

// Small helper: send JSON to a cart route with the login token (authFetch adds it)
function sendJson(path: string, method: string, body?: unknown) {
  return authFetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);

  // Load the cart whenever the customer logs in or out.
  useEffect(() => {
    async function load() {
      if (!isLoggedIn) {
        setCart(null); // logged out: nothing to show
        return;
      }
      // A guest pressed Add before logging in: add that dish now (#3, #15)
      const pending = sessionStorage.getItem(PENDING_ADD);
      if (pending !== null) {
        sessionStorage.removeItem(PENDING_ADD);
        await sendJson("/api/cart/items", "POST", JSON.parse(pending));
      }
      const result = await authFetch("/api/cart");
      if (result.status.state === "success") {
        setCart(result.data as Cart);
      }
    }
    load();
  }, [isLoggedIn]); // run again when isLoggedIn changes

  // Add 1 of a dish (and size). The backend replies with the whole new cart.
  // A 409 comes back as a failure whose message is "Your cart has food from ... Start a new cart?"
  async function addItem(menuItemId: number, sizeId: number | null) {
    const result = await sendJson("/api/cart/items", "POST", {
      menu_item_id: menuItemId,
      size_id: sizeId,
    });
    if (result.status.state === "success") {
      setCart(result.data as Cart);
    }
    return result.status;
  }

  // Change a line's quantity. 0 removes the line (backend Rule 6).
  async function changeQuantity(lineId: number, quantity: number) {
    const result = await sendJson(`/api/cart/items/${lineId}`, "PATCH", {
      quantity,
    });
    if (result.status.state === "success") {
      setCart(result.data as Cart);
    }
    return result.status;
  }

  // Empty the whole cart (used for "Yes, start a new cart")
  async function emptyCart() {
    const result = await sendJson("/api/cart", "DELETE");
    if (result.status.state === "success") {
      setCart({
        restaurant_id: null,
        restaurant_name: null,
        lines: [],
        item_count: 0,
        total: 0,
      });
    }
    return result.status;
  }

  return (
    <CartContext.Provider value={{ cart, addItem, changeQuantity, emptyCart }}>
      {children}
    </CartContext.Provider>
  );
}

// useCart = the easy way for a component to read the shared cart
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return value;
}

// Remember a guest's Add, so CartProvider can add it after they log in
// eslint-disable-next-line react-refresh/only-export-components
export function savePendingAdd(menuItemId: number, sizeId: number | null) {
  sessionStorage.setItem(
    PENDING_ADD,
    JSON.stringify({ menu_item_id: menuItemId, size_id: sizeId }),
  );
}
