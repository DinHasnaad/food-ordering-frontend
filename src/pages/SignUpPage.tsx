// SignUpPage.tsx
// The Sign up page (screenshot 03 style): a short welcome on the left,
// and a card with Log in / Sign up tabs and the form on the right.
// HTMX sends the form to POST /api/auth/signup (see hx-post on the form).
// useHtmxForm (shared with Log in) tells us the ApiStatus: idle / loading / success / failure.
// NEW (#10): the SAME page is the "Become a partner" sign up when partner={true}
// (route /partner/signup). Only the words and the address it posts to change:
// POST /api/auth/partner-signup makes a restaurant_owner account (the backend sets the role).

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../api";
import { useHtmxForm } from "../useHtmxForm";
import { isStrongPassword, PASSWORD_RULE_MESSAGE } from "../passwordRules"; // NEW (#13): shared rules

// One optional message per box. Empty = no error for that box.
type FormErrors = {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirm?: string;
};

// Same rules as the backend, so the customer sees mistakes straight away.
// It reads the boxes by their "name" (the same names HTMX sends to the backend).
function findErrors(form: HTMLFormElement): FormErrors {
  const data = new FormData(form);
  const fullName = String(data.get("full_name"));
  const email = String(data.get("email"));
  const phone = String(data.get("phone"));
  const password = String(data.get("password"));
  const confirm = String(data.get("confirm"));

  const found: FormErrors = {};
  if (fullName.trim().length < 2) {
    found.fullName = "Please enter your name";
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    found.email = "Please enter a valid email";
  }
  if (!/^07\d{9}$/.test(phone)) {
    found.phone = "UK mobile: 11 digits starting 07";
  }
  // NEW (#13): the rules now live in passwordRules.ts (Forgot password uses them too)
  if (!isStrongPassword(password)) {
    found.password = PASSWORD_RULE_MESSAGE;
  }
  if (confirm !== password) {
    found.confirm = "Passwords do not match";
  }
  return found;
}

// NEW (#10): partner = true on /partner/signup. "?" = optional, so <SignUpPage /> still works.
function SignUpPage({ partner = false }: { partner?: boolean }) {
  const [errors, setErrors] = useState<FormErrors>({});
  const navigate = useNavigate();

  // The shared hook: checks the boxes, then HTMX sends the form.
  const { formRef, status } = useHtmxForm({
    // Return true = all boxes OK, HTMX may send
    validate: (form) => {
      const found = findErrors(form);
      setErrors(found);
      return Object.keys(found).length === 0;
    },
    // CALLBACK when the backend says OK: go to Log in with a green message
    onSuccess: () => {
      navigate("/login", {
        state: {
          message: partner
            ? "Partner account created. Log in to add your restaurant."
            : "Account created. Please log in.",
        },
      });
    },
  });

  return (
    <main className="auth-page">
      {/* Left side: welcome text */}
      <section className="auth-intro">
        <span className="tag tag-time">⚡ Takes 30 seconds</span>
        {/* NEW (#10): partner words or customer words */}
        {partner ? (
          <>
            <h1>Become a SnackTrack partner</h1>
            <p className="muted">
              Put your restaurant in front of hungry customers nearby. Add your
              restaurant and menu; we check them and put them live.
            </p>
            <ul className="perks">
              <li>🏪 Add one or more restaurants</li>
              <li>🍽️ Manage dishes, prices and allergens</li>
              <li>✅ Checked by our team before going live</li>
            </ul>
          </>
        ) : (
          <>
            <h1>Create your SnackTrack account</h1>
            <p className="muted">
              Sign up once, then order quick snacks and watch the live countdown
              to your door.
            </p>
            <ul className="perks">
              <li>⚡ Every dish ready in 10 minutes or less</li>
              <li>🥜 Allergy filters on every menu</li>
              <li>🌱 Veg, vegan, halal and non-halal labels</li>
            </ul>
          </>
        )}
      </section>

      {/* Right side: the card with tabs and the form */}
      <section className="auth-card">
        <div className="tabs">
          <Link to="/login" className="tab">
            Log in
          </Link>
          <span className="tab active">
            {partner ? "Partner sign up" : "Sign up"}
          </span>
        </div>

        {/* noValidate = use OUR checks, not the browser's pop-ups */}
        {/* hx-post = HTMX sends this form to the backend when submitted
            hx-ext="json-enc" = send it as JSON (set up in htmx.ts)
            hx-swap="none" = don't change the page; React shows the result
            hx-params="not confirm" = don't send the Confirm password box to the backend */}
        <form
          ref={formRef}
          noValidate
          hx-post={`${API_URL}/api/auth/${partner ? "partner-signup" : "signup"}`}
          hx-ext="json-enc"
          hx-swap="none"
          hx-params="not confirm"
        >
          <label htmlFor="fullName">Name</label>
          <input id="fullName" className="input" name="full_name" />
          {errors.fullName && <p className="field-error">{errors.fullName}</p>}

          <label htmlFor="email">Email</label>
          <input id="email" type="email" className="input" name="email" />
          {errors.email && <p className="field-error">{errors.email}</p>}

          <label htmlFor="phone">UK mobile</label>
          <input
            id="phone"
            className="input"
            placeholder="07..."
            name="phone"
          />
          {errors.phone && <p className="field-error">{errors.phone}</p>}

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            name="password"
          />
          {errors.password && <p className="field-error">{errors.password}</p>}

          <label htmlFor="confirm">Confirm password</label>
          <input
            id="confirm"
            type="password"
            className="input"
            name="confirm"
          />
          {errors.confirm && <p className="field-error">{errors.confirm}</p>}

          {/* Server message, e.g. "Email already used". Only a "failure" status has a message. */}
          {status.state === "failure" && (
            <p className="form-message error">{status.message}</p>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={status.state === "loading"}
          >
            {status.state === "loading"
              ? "Creating account..."
              : "Create account"}
          </button>
        </form>

        <p className="switch muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
        {/* NEW (#10): link between the two kinds of sign up */}
        <p className="switch muted">
          {partner ? (
            <>
              Want to order food? <Link to="/signup">Customer sign up</Link>
            </>
          ) : (
            <>
              Own a restaurant?{" "}
              <Link to="/partner/signup">Become a partner</Link>
            </>
          )}
        </p>
      </section>
    </main>
  );
}

export default SignUpPage;
