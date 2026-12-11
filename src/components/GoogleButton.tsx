// GoogleButton.tsx
// The "Sign in with Google" button, used on BOTH the Log in and Sign up pages.
// 1. Loads Google's own script and draws Google's button
// 2. When the customer picks their Google account, Google gives us a "credential" (ID token)
// 3. We send it to OUR backend POST /api/auth/google, which checks it and returns OUR token
// 4. Save our token in AuthContext and go Home

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { postJson } from "../api";
import type { ApiStatus } from "../api";
import { useAuth } from "../context/AuthContext";

// The Client ID from Google Cloud, read from .env (VITE_GOOGLE_CLIENT_ID)
const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// The small part of Google's script that we use, so TypeScript knows its shape
type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (reply: { credential: string }) => void;
      }) => void;
      renderButton: (
        element: HTMLElement,
        options: { theme: string; size: string; text: string; width: number },
      ) => void;
    };
  };
};

// What our backend sends back after a good Google log in
type LoginReply = { access_token: string; token_type: string };

function GoogleButton() {
  const buttonRef = useRef<HTMLDivElement>(null); // the empty box Google draws its button in
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const navigate = useNavigate();
  const { logIn } = useAuth();

  useEffect(() => {
    // Runs when the customer has picked their Google account
    async function handleGoogleReply(reply: { credential: string }) {
      setStatus({ state: "loading" });
      // Shared fetch helper from api.ts (this is not a form, so no HTMX here)
      const result = await postJson("/api/auth/google", {
        credential: reply.credential,
      });
      setStatus(result.status);
      if (result.status.state === "success") {
        logIn((result.data as LoginReply).access_token); // save OUR token for the whole app
        navigate("/");
      }
    }

    // Draws Google's button once Google's script has loaded
    function showButton() {
      const google = (window as unknown as { google: GoogleAccounts }).google;
      if (buttonRef.current === null) return;
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleReply,
      });
      google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: 320,
      });
    }

    // Load Google's script only once, even if both pages use this button
    const existing = document.getElementById(
      "google-script",
    ) as HTMLScriptElement | null;
    if (existing === null) {
      const script = document.createElement("script");
      script.id = "google-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = showButton; // draw the button when the script is ready
      document.body.appendChild(script);
    } else if ("google" in window) {
      showButton(); // already loaded earlier
    } else {
      existing.addEventListener("load", showButton); // still loading: wait for it
    }
  }, [logIn, navigate]);

  return (
    <div className="google-login">
      <div className="or-line">
        <span>or</span>
      </div>
      <div ref={buttonRef}></div>
      {status.state === "loading" && (
        <p className="muted">Signing you in with Google...</p>
      )}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
    </div>
  );
}

export default GoogleButton;
