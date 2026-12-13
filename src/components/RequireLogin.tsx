// RequireLogin.tsx
// A "guard" component for pages that only logged-in customers may see
// (Profile now; Cart checkout and My orders later).
// Logged in  -> shows the page inside it (children).
// Logged out -> sends the customer to Log in, and remembers which page they wanted,
//               so Log in can bring them straight back afterwards.

import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function RequireLogin({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const location = useLocation(); // the page they tried to open, e.g. /profile

  if (!isLoggedIn) {
    // Navigate = change page straight away. "replace" = don't keep this step in the Back history.
    // state.from = where to come back to after logging in
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

export default RequireLogin;
