// AuthContext.tsx
// Remembers who is logged in, for the WHOLE app.
// Any page or component can ask "is someone logged in?" with useAuth(),
// instead of passing the token down from page to page.
// Since #8 it keeps TWO tokens:
//   access token  (15 min) -> sent with every request
//   refresh token (7 days) -> swapped for a new access token when it runs out (see authFetch in api.ts)

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { postJson } from "../api";

// What every component can read or call
type AuthContextValue = {
  token: string | null; // the access token, or null if logged out
  isLoggedIn: boolean;
  logIn: (accessToken: string, refreshToken: string) => void; // save both tokens after a good log in
  logOut: () => Promise<void>; // tell the backend, then forget both tokens
};

// The "shared box". It starts empty (null) until AuthProvider fills it.
const AuthContext = createContext<AuthContextValue | null>(null);

// AuthProvider wraps the whole app (in main.tsx) so everything inside can use it
export function AuthProvider({ children }: { children: ReactNode }) {
  // Start with any token saved in the browser, so a page refresh keeps you logged in
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );

  function logIn(accessToken: string, refreshToken: string) {
    localStorage.setItem("token", accessToken); // keep them after a page refresh
    localStorage.setItem("refreshToken", refreshToken);
    setToken(accessToken); // tell React: redraw, someone is logged in
  }

  async function logOut() {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken !== null) {
      // Ask the backend to revoke the refresh token, so it can never be used again
      await postJson("/api/auth/logout", { refresh_token: refreshToken });
    }
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    setToken(null);
  }

  // authFetch (api.ts) sends the event "auth:expired" when the refresh token no longer works.
  // Then we show the customer as logged out.
  useEffect(() => {
    function handleExpired() {
      setToken(null);
    }
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  return (
    <AuthContext.Provider
      value={{ token, isLoggedIn: token !== null, logIn, logOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// useAuth = the easy way for a component to read the shared box
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return value;
}
