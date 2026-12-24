// RequireRole.tsx (NEW #10)
// A "guard" like RequireLogin, for pages that only ONE role may see,
// e.g. the Owner dashboard (restaurant_owner) or the admin's Pending page (admin).
// Logged out      -> Log in first, then back to this page (same as RequireLogin)
// Wrong role      -> sent Home (a customer has no business on /owner)
// Right role      -> shows the page inside it (children)
// The backend checks the role again on every request, so this is for a tidy screen, not for safety.

import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../context/AuthContext";

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { isLoggedIn, role: myRole } = useAuth();
  const location = useLocation();

  if (!isLoggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (myRole !== role) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default RequireRole;
