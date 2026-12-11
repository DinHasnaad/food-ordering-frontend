// SignUpPage.tsx
// The Sign up page (screenshot 03 style): a short welcome on the left,
// and a card with Log in / Sign up tabs and the form on the right.
// HTMX sends the form to POST /api/auth/signup (see hx-post on the form).
// useHtmxForm (shared with Log in) tells us the ApiStatus: idle / loading / success / failure.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../api";
import { useHtmxForm } from "../useHtmxForm";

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
    found.fullName = "Please enter your full name";
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    found.email = "Please enter a valid email";
  }
  if (!/^07\d{9}$/.test(phone)) {
    found.phone = "UK mobile: 11 digits starting 07";
  }
  const strong =
    password.length >= 8 &&
    /[A-Z]/.test(password) && // an upper case letter
    /[a-z]/.test(password) && // a lower case letter
    /[0-9]/.test(password) && // a number
    /[^A-Za-z0-9]/.test(password); // a special character
  if (!strong) {
    found.password =
      "8+ characters with upper case, lower case, a number and a special character";
  }
  if (confirm !== password) {
    found.confirm = "Passwords do not match";
  }
  return found;
}

function SignUpPage() {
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
        state: { message: "Account created. Please log in." },
      });
    },
  });

  return (
    <main className="auth-page">
      {/* Left side: welcome text */}
      <section className="auth-intro">
        <span className="tag tag-time">⚡ Takes 30 seconds</span>
        <h1>Create your SnackTrack account</h1>
        <p className="muted">
          Sign up once, then order quick snacks and watch the live countdown to
          your door.
        </p>
        <ul className="perks">
          <li>⚡ Every dish ready in 10 minutes or less</li>
          <li>🥜 Allergy filters on every menu</li>
          <li>🌱 Veg, vegan, halal and non-halal labels</li>
        </ul>
      </section>

      {/* Right side: the card with tabs and the form */}
      <section className="auth-card">
        <div className="tabs">
          <Link to="/login" className="tab">
            Log in
          </Link>
          <span className="tab active">Sign up</span>
        </div>

        {/* noValidate = use OUR checks, not the browser's pop-ups */}
        {/* hx-post = HTMX sends this form to the backend when submitted
            hx-ext="json-enc" = send it as JSON (set up in htmx.ts)
            hx-swap="none" = don't change the page; React shows the result
            hx-params="not confirm" = don't send the Confirm password box to the backend */}
        <form
          ref={formRef}
          noValidate
          hx-post={`${API_URL}/api/auth/signup`}
          hx-ext="json-enc"
          hx-swap="none"
          hx-params="not confirm"
        >
          <label htmlFor="fullName">Full name</label>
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
      </section>
    </main>
  );
}

export default SignUpPage;
