// AuthContext.tsx
// Remembers who is logged in, for the WHOLE app.
// Any page or component can ask "is someone logged in?" with useAuth(),
// instead of passing the token down from page to page.

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

// What every component can read or call
type AuthContextValue = {
  token: string | null; // the JWT from the backend, or null if logged out
  isLoggedIn: boolean;
  logIn: (token: string) => void; // save the token after a good log in
  logOut: () => void; // forget the token
};

// The "shared box". It starts empty (null) until AuthProvider fills it.
const AuthContext = createContext<AuthContextValue | null>(null);

// AuthProvider wraps the whole app (in main.tsx) so everything inside can use it
export function AuthProvider({ children }: { children: ReactNode }) {
  // Start with any token saved in the browser, so a page refresh keeps you logged in
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );

  function logIn(newToken: string) {
    localStorage.setItem("token", newToken); // keep it after a refresh
    setToken(newToken); // tell React: redraw, someone is logged in
  }

  function logOut() {
    localStorage.removeItem("token");
    setToken(null);
  }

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
