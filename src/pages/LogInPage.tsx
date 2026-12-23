// LogInPage.tsx
// The Log in page (screenshot 03 style). HTMX sends the email and password to
// POST /api/auth/login. The shared useHtmxForm hook gives us the ApiStatus,
// and on success we save the token in AuthContext, then go to Home.

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../api";
import { useAuth } from "../context/AuthContext";
import { useHtmxForm } from "../useHtmxForm";
import GoogleButton from "../components/GoogleButton";

// What the backend sends back after a good log in
type LoginReply = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

function LogInPage() {
  const [emptyError, setEmptyError] = useState(""); // shown if a box is empty
  const navigate = useNavigate();
  const { logIn } = useAuth();

  // useLocation = details about how we got here. After sign up,
  // the Sign up page sends { message: 'Account created...' } along with it.
  const location = useLocation();
  const successMessage: string | undefined = location.state?.message;
  // If RequireLogin sent us here, "from" is the page they wanted (e.g. /profile)
  const goBackTo: string = location.state?.from ?? "/";

  // The SAME shared hook as Sign up
  const { formRef, status } = useHtmxForm({
    validate: (form) => {
      const data = new FormData(form);
      if (
        String(data.get("username")).trim() === "" ||
        String(data.get("password")) === ""
      ) {
        setEmptyError("Please enter your email and password");
        return false;
      }
      setEmptyError("");
      return true;
    },
    // CALLBACK when the backend says OK: save the tokens, go back to the page they wanted (or Home)
    onSuccess: (data) => {
      const reply = data as LoginReply;
      logIn(reply.access_token, reply.refresh_token); // save BOTH tokens
      navigate(goBackTo);
    },
  });

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <span className="tag tag-time">⚡ Welcome back</span>
        <h1>
          Log in to order.
          <br />
          Your food is minutes away.
        </h1>
        <p className="muted">
          Look around as a guest any time. You only need to log in to check out
          and watch the live countdown.
        </p>
      </section>

      <section className="auth-card">
        <div className="tabs">
          <span className="tab active">Log in</span>
          <Link to="/signup" className="tab">
            Sign up
          </Link>
        </div>

        {/* Green message after signing up */}
        {successMessage && (
          <p className="form-message success">✓ {successMessage}</p>
        )}

        {/* No hx-ext here: the OAuth2 login expects normal "form data",
            which is what HTMX sends by default. The email box is named "username"
            because that is the field name OAuth2 uses. */}
        <form
          ref={formRef}
          noValidate
          hx-post={`${API_URL}/api/auth/login`}
          hx-swap="none"
        >
          <label htmlFor="email">Email</label>
          <input id="email" type="email" className="input" name="username" />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            name="password"
          />

          {/* NEW (#13): link to reset a forgotten password */}
          <p className="forgot-link">
            <Link to="/forgot-password">Forgot password?</Link>
          </p>

          {/* One message for any failure: never says WHICH box was wrong */}
          {emptyError && <p className="form-message error">{emptyError}</p>}
          {status.state === "failure" && (
            <p className="form-message error">{status.message}</p>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={status.state === "loading"}
          >
            {status.state === "loading" ? "Logging in..." : "Log in →"}
          </button>
        </form>
        {/* Google sign in: same button on Log in and Sign up */}
        <GoogleButton />
        <p className="switch muted">
          New here? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </main>
  );
}

export default LogInPage;
