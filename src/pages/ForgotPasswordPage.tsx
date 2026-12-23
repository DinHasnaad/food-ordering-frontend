// ForgotPasswordPage.tsx (#13, fe #9)
// "Forgot password?" in 2 steps on ONE page:
//   Step "email": the customer types their email -> POST /api/auth/forgot-password
//   Step "code":  they type the 6-digit code from the email + a new password
//                 -> POST /api/auth/reset-password -> back to Log in with a green message
// postJson (api.ts) sends the CSRF token for us.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react"; // SubmitEvent replaces the old (deprecated) FormEvent
import { Link, useNavigate } from "react-router-dom";
import { postJson } from "../api";
import type { ApiStatus } from "../api";
import { isStrongPassword, PASSWORD_RULE_MESSAGE } from "../passwordRules";
import "./ForgotPasswordPage.css";

const WAIT_SECONDS = 60; // same as the backend: one new code per minute

function ForgotPasswordPage() {
  const navigate = useNavigate();
  // UNION TYPE: the page is always on exactly one of these 2 steps
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [boxError, setBoxError] = useState(""); // a box filled in wrongly (checked in the browser)
  const [info, setInfo] = useState(""); // green message, e.g. "we've sent a code"
  const [secondsLeft, setSecondsLeft] = useState(0); // countdown before "Send a new code"

  // Count down 1 second at a time while secondsLeft > 0.
  // setTimeout runs once; changing secondsLeft runs this again, so it repeats until 0.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer); // page closed: stop the timer
  }, [secondsLeft]);

  // A box is filled in wrongly: show that message, and hide the backend's old message
  // (otherwise "Wrong code" from the last try would stay on screen under it)
  function showBoxError(message: string) {
    setBoxError(message);
    setStatus({ state: "idle" });
  }

  // Ask the backend to email a code. Used by "Send code" and "Send a new code".
  async function sendCode() {
    setStatus({ state: "loading" });
    const result = await postJson("/api/auth/forgot-password", { email });
    setStatus(result.status);
    if (result.status.state === "success") {
      setInfo((result.data as { message: string }).message);
      setStep("code");
      setSecondsLeft(WAIT_SECONDS); // start the 60-second wait
    }
  }

  // Step "email": check the box, then send
  async function handleEmailSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stay on the page (React sends it, not the browser)
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      showBoxError("Please enter a valid email");
      return;
    }
    setBoxError("");
    await sendCode();
  }

  // Step "code": check the boxes, then reset the password
  async function handleCodeSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const code = String(data.get("code")).trim();
    const password = String(data.get("password"));
    const confirm = String(data.get("confirm"));

    if (!/^\d{6}$/.test(code)) {
      showBoxError("The code is the 6 numbers in the email");
      return;
    }
    if (!isStrongPassword(password)) {
      showBoxError(PASSWORD_RULE_MESSAGE);
      return;
    }
    if (confirm !== password) {
      showBoxError("Passwords do not match");
      return;
    }
    setBoxError("");
    setInfo("");

    setStatus({ state: "loading" });
    const result = await postJson("/api/auth/reset-password", {
      email,
      code,
      new_password: password,
    });
    setStatus(result.status); // e.g. "Wrong code. 4 tries left." or "This code has expired..."
    if (result.status.state === "success") {
      // Same green message the Log in page already shows after sign up
      navigate("/login", {
        state: { message: "Password changed, please log in." },
      });
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-intro">
        <span className="tag tag-time">🔑 Forgot password</span>
        <h1>Get back into your account</h1>
        <p className="muted">
          We'll email you a 6-digit code. It works once and runs out in 10
          minutes.
        </p>
      </section>

      <section className="auth-card">
        {step === "email" && (
          <form noValidate onSubmit={handleEmailSubmit}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {boxError && <p className="form-message error">{boxError}</p>}
            {status.state === "failure" && (
              <p className="form-message error">{status.message}</p>
            )}
            <button
              type="submit"
              className="btn-primary"
              disabled={status.state === "loading"}
            >
              {status.state === "loading" ? "Sending..." : "Send code"}
            </button>
          </form>
        )}

        {step === "code" && (
          <form noValidate onSubmit={handleCodeSubmit}>
            {info && <p className="form-message success">✓ {info}</p>}
            <p className="muted small">
              Sent to <strong>{email}</strong>
            </p>

            <label htmlFor="code">6-digit code</label>
            {/* inputMode="numeric" = phones show the number keypad */}
            <input
              id="code"
              name="code"
              className="input code-input"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
            />

            <label htmlFor="password">New password</label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
            />

            <label htmlFor="confirm">Confirm new password</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              className="input"
            />

            {boxError && <p className="form-message error">{boxError}</p>}
            {status.state === "failure" && (
              <p className="form-message error">{status.message}</p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={status.state === "loading"}
            >
              {status.state === "loading" ? "Saving..." : "Change password"}
            </button>

            {/* The 60-second wait, then the customer can ask again */}
            <button
              type="button"
              className="resend"
              disabled={secondsLeft > 0 || status.state === "loading"}
              onClick={sendCode}
            >
              {secondsLeft > 0
                ? `Send a new code in ${secondsLeft}s`
                : "Send a new code"}
            </button>
          </form>
        )}

        <p className="switch muted">
          Remembered it? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;
