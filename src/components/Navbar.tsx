// Navbar.tsx
// The top menu shown on EVERY page: logo, links, and the cart icon.

// Link = React Router's version of <a>. It changes page WITHOUT reloading the whole site.
import { Link } from "react-router-dom";

function Navbar() {
  // Placeholders for now. In story #4 (log in) these come from AuthContext,
  // and in story #6 (cart) the count comes from CartContext.
  const isLoggedIn = false;
  const cartCount = 0;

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
        <Link to="/">Home</Link>

        {/* Ternary: show different links depending on whether someone is logged in */}
        {isLoggedIn ? (
          <>
            <Link to="/profile">Profile</Link>
            <button className="link-button">Log out</button>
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
        <span className="button cart">
          🛒 Cart <span className="cart-count">{cartCount}</span>
        </span>
      </div>
    </nav>
  );
}

export default Navbar;
