// Navbar.tsx
// The top menu shown on EVERY page: logo, links, and the cart icon.

// Link = React Router's version of <a>. It changes page WITHOUT reloading the whole site.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authFetch } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext"; // NEW (#6)
import Bell from "./Bell"; // NEW (#35)
import { clearLocation, LOCATION_CHANGED, loadLocation } from "../location"; // NEW (#23)

function Navbar() {
  // Who is logged in comes from AuthContext (shared by the whole app)
  const { isLoggedIn, logOut, role, token } = useAuth(); // NEW (#10): role, token
  const navigate = useNavigate();

  // NEW (#6): the number of items comes from CartContext (0 when logged out)
  const { cart } = useCart();
  const cartCount = cart?.item_count ?? 0; // ?. and ?? = "if cart is null, use 0"

  // NEW (#54): the customer's first name for "👤 Sam" (like the screenshots).
  // Loaded from GET /api/users/me whenever someone logs in (only shown while logged in).
  const [firstName, setFirstName] = useState("");
  useEffect(() => {
    if (!isLoggedIn) return;
    async function loadName() {
      const result = await authFetch("/api/users/me");
      if (result.status.state === "success") {
        const fullName = (result.data as { full_name: string }).full_name;
        setFirstName(fullName.split(" ")[0]); // "Sam Smith" -> "Sam"
      }
    }
    loadName();
    // CHANGED (#11): token added, not only isLoggedIn. Logging in as someone else WITHOUT logging out
    // first keeps isLoggedIn true, so the old name (e.g. the owner's) stayed in the navbar.
    // A new log in always gives a new token, so the name now reloads every time.
  }, [isLoggedIn, token]);

  // NEW (#23): the delivery address, shown top right on every page ("📍 12 Camden High Street").
  // It reloads whenever the address is saved or forgotten (the LOCATION_CHANGED event).
  const [address, setAddress] = useState(() => loadLocation()?.label ?? "");
  useEffect(() => {
    const update = () => setAddress(loadLocation()?.label ?? "");
    window.addEventListener(LOCATION_CHANGED, update);
    return () => window.removeEventListener(LOCATION_CHANGED, update);
  }, []);

  // Log out: forget the token, then go to Home
  async function handleLogOut() {
    await logOut();
    navigate("/");
  }

  return (
    <nav className="navbar">
      {/* Logo: the ⚡ bolt + name, goes to Home */}
      <Link to="/" className="logo">
        <span className="bolt">⚡</span>
        {/* Name with the tagline underneath */}
        <span className="logo-text">
          SnackTrack
          <small className="tagline">Quick food, tracked to your door</small>
        </span>
      </Link>

      <div className="nav-links">
        {/* NEW (#23): where the food is going; click to change it (Home shows the box) */}
        {address && (
          <button
            type="button"
            className="address-pill"
            title={`Delivering to ${address}. Click to change.`}
            onClick={() => {
              clearLocation(); // forget it; Home shows the box to type a new one
              navigate("/");
            }}
          >
            📍 {address}
          </button>
        )}
        <Link to="/">Home</Link>

        {/* Ternary: show different links depending on whether someone is logged in */}
        {isLoggedIn ? (
          <>
            {/* NEW (#10): owners get their dashboard instead of My orders
                NEW (#11): and the admin gets the Admin page */}
            {role === "restaurant_owner" && (
              <Link to="/owner">Owner dashboard</Link>
            )}
            {role === "admin" && <Link to="/admin">Admin</Link>}
            {role === "customer" && <Link to="/orders">My orders</Link>}
            <Bell /> {/* NEW (#35): the 🔔 with the unread count */}
            {/* NEW (#54): "👤 Sam" opens the Profile page ("Profile" until the name loads) */}
            <Link to="/profile">👤 {firstName || "Profile"}</Link>
            <button className="link-button" onClick={handleLogOut}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="button ghost">
              Log in
            </Link>
            <Link to="/signup" className="button">
              Sign up
            </Link>
          </>
        )}

        {/* Red Cart button with the number of items in a small bubble */}
        {/* NEW (#6): now a Link to the Cart page */}
        {/* CHANGED (#10, #11): only for customers and guests (owners and the admin don't order food) */}
        {(role === "customer" || role === null) && (
          <Link to="/cart" className="button cart">
            🛒 Cart <span className="cart-count">{cartCount}</span>
          </Link>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
