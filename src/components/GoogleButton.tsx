// GoogleButton.tsx
// OUR OWN "Continue with Google" button, used on BOTH the Log in and Sign up pages.
// We draw the button ourselves (instead of Google's ready-made one), so it never
// shows "Continue as <name>" and it matches the SnackTrack style.
// 1. Load Google's script once
// 2. On click, Google opens its sign-in popup; the customer picks their account
// 3. Google gives us a one-time CODE
// 4. We send the code to OUR backend POST /api/auth/google, which swaps it with Google
//    and returns OUR token
// 5. Save our token in AuthContext and go Home

import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { postJson } from "../api";
import type { ApiStatus } from "../api";
import { useAuth } from "../context/AuthContext";

// The Client ID from Google Cloud, read from .env (VITE_GOOGLE_CLIENT_ID)
const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// The small part of Google's script that we use, so TypeScript knows its shape
type CodeClient = { requestCode: () => void };
type GoogleAccounts = {
  accounts: {
    oauth2: {
      initCodeClient: (options: {
        client_id: string;
        scope: string;
        ux_mode: "popup";
        callback: (reply: { code?: string; error?: string }) => void;
      }) => CodeClient;
    };
  };
};

// What our backend sends back after a good Google log in
type LoginReply = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

function GoogleButton() {
  const codeClientRef = useRef<CodeClient | null>(null); // Google's popup helper, once loaded
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const navigate = useNavigate();
  const { logIn } = useAuth();
  // The page to go back to after logging in (set by RequireLogin), otherwise Home
  const goBackTo: string = useLocation().state?.from ?? "/";

  useEffect(() => {
    // Runs when the customer has finished in Google's popup
    async function handleGoogleReply(reply: { code?: string; error?: string }) {
      if (reply.code === undefined) {
        setStatus({
          state: "failure",
          message: "Google sign in was cancelled",
        });
        return;
      }
      setStatus({ state: "loading" });
      // Shared fetch helper from api.ts (this is not a form, so no HTMX here)
      const result = await postJson("/api/auth/google", { code: reply.code });
      setStatus(result.status);
      if (result.status.state === "success") {
        const reply = result.data as LoginReply;
        logIn(reply.access_token, reply.refresh_token); // save OUR tokens for the whole app
        navigate(goBackTo);
      }
    }

    // Prepare Google's popup once Google's script has loaded
    function setUpGoogle() {
      const google = (window as unknown as { google: GoogleAccounts }).google;
      codeClientRef.current = google.accounts.oauth2.initCodeClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "openid email profile", // we only ask for their name and email
        ux_mode: "popup",
        callback: handleGoogleReply,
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
      script.onload = setUpGoogle;
      document.body.appendChild(script);
    } else if ("google" in window) {
      setUpGoogle(); // already loaded earlier
    } else {
      existing.addEventListener("load", setUpGoogle); // still loading: wait for it
    }
  }, [logIn, navigate, goBackTo]);

  // On click: open Google's popup (only if the script is ready)
  function handleClick() {
    codeClientRef.current?.requestCode();
  }

  return (
    <div className="google-login">
      <div className="or-line">
        <span>or</span>
      </div>
      <button
        type="button"
        className="btn-google"
        onClick={handleClick}
        disabled={status.state === "loading"}
      >
        <span className="google-g">G</span>
        {status.state === "loading"
          ? "Signing you in..."
          : "Continue with Google"}
      </button>
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
    </div>
  );
}

export default GoogleButton;
