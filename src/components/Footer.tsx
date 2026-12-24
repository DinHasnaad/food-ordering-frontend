// Footer.tsx (screenshot 01)
// The thin line at the bottom of every page.
// CHANGED (#10): "Become a partner restaurant" is now a link to the partner sign up.

import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="site-footer">
      <span>© 2026 SnackTrack (training project)</span>
      <span>Test payments only</span>
      <span>Allergen info is shown on every dish</span>
      {/* style: same grey as the other footer text (not the default blue link colour) */}
      <Link to="/partner/signup" style={{ color: "inherit" }}>
        Become a partner restaurant
      </Link>
    </footer>
  );
}

export default Footer;
