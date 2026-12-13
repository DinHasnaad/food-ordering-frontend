// ProfilePage.tsx
// The logged-in customer's profile (frontend #5, backend #9).
// 1. Loads GET /api/users/me and fills the form.
// 2. The customer changes name, phone or delivery address and presses Save.
// 3. Sends PUT /api/users/me and shows a green "Profile updated" message.
// Uses authFetch (not HTMX) because these calls need the login token,
// and authFetch already adds it and quietly refreshes it when it runs out.
// Only logged-in customers get here: App.tsx wraps this page in RequireLogin.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import "./ProfilePage.css";

// The parts of the backend's UserOut that we show here
type Profile = {
  full_name: string;
  email: string;
  phone: string | null;
  address_line: string | null;
  city: string | null;
  postcode: string | null;
};

// One optional message per box (same idea as the Sign up page)
type FormErrors = {
  fullName?: string;
  phone?: string;
};

// Same rules as sign up and the backend's UserUpdate, so mistakes show straight away
function findErrors(data: FormData): FormErrors {
  const found: FormErrors = {};
  const fullName = String(data.get("full_name")).trim();
  const phone = String(data.get("phone")).trim();
  if (fullName.length < 2 || fullName.length > 100) {
    found.fullName = "Please enter your full name (2 to 100 characters)";
  }
  if (phone !== "" && !/^07\d{9}$/.test(phone)) {
    found.phone = "UK mobile: 11 digits starting 07";
  }
  return found;
}

// An empty box is sent as null ("not filled in"), because the backend's phone rule
// would reject an empty text "".
function textOrNull(data: FormData, name: string): string | null {
  const value = String(data.get(name)).trim();
  return value === "" ? null : value;
}

function ProfilePage() {
  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [saveStatus, setSaveStatus] = useState<ApiStatus>({ state: "idle" });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  // Load the profile once, when the page opens
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/users/me");
      setLoadStatus(result.status);
      if (result.status.state === "success") {
        setProfile(result.data as Profile);
      }
    }
    load();
  }, []);

  // Runs when Save is pressed. SubmitEvent replaces the old (deprecated) FormEvent.
  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    const data = new FormData(event.currentTarget); // read all the boxes by their "name"

    const found = findErrors(data);
    setErrors(found);
    if (Object.keys(found).length > 0) return; // a box is wrong: don't send

    setSaveStatus({ state: "loading" });
    const result = await authFetch("/api/users/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      // Same field names as the backend's UserUpdate schema (email can't be changed)
      body: JSON.stringify({
        full_name: String(data.get("full_name")).trim(),
        phone: textOrNull(data, "phone"),
        address_line: textOrNull(data, "address_line"),
        city: textOrNull(data, "city"),
        postcode: textOrNull(data, "postcode"),
      }),
    });
    setSaveStatus(result.status);
    if (result.status.state === "success") {
      setProfile(result.data as Profile); // show what the backend saved (e.g. postcode in capitals)
    }
  }

  if (loadStatus.state === "loading") {
    return (
      <main className="page">
        <p className="muted">Loading your profile...</p>
      </main>
    );
  }
  if (loadStatus.state === "failure" || profile === null) {
    return (
      <main className="page">
        <p className="form-message error">
          {loadStatus.state === "failure"
            ? loadStatus.message
            : "Something went wrong."}
        </p>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="profile-card">
        <h1>My profile</h1>

        {/* key={profile.email + profile.postcode}: after Save, React redraws the form
            with the saved values. defaultValue = the starting text in each box. */}
        <form
          onSubmit={handleSave}
          noValidate
          key={`${profile.email}-${profile.postcode}`}
        >
          <label>
            Email (cannot be changed)
            <input className="input" value={profile.email} disabled />
          </label>

          <label>
            Full name
            <input
              className="input"
              name="full_name"
              defaultValue={profile.full_name}
            />
            {errors.fullName && (
              <span className="field-error">{errors.fullName}</span>
            )}
          </label>

          <label>
            Phone
            <input
              className="input"
              name="phone"
              defaultValue={profile.phone ?? ""}
              placeholder="07123456789"
            />
            {errors.phone && (
              <span className="field-error">{errors.phone}</span>
            )}
          </label>

          <h2>Delivery address</h2>
          <label>
            Address
            <input
              className="input"
              name="address_line"
              defaultValue={profile.address_line ?? ""}
              placeholder="12 Camden High Street"
            />
          </label>
          <div className="profile-row">
            <label>
              City
              <input
                className="input"
                name="city"
                defaultValue={profile.city ?? ""}
                placeholder="London"
              />
            </label>
            <label>
              Postcode
              <input
                className="input"
                name="postcode"
                defaultValue={profile.postcode ?? ""}
                placeholder="NW1 8AH"
              />
            </label>
          </div>

          <button
            className="btn-primary"
            disabled={saveStatus.state === "loading"}
          >
            {saveStatus.state === "loading" ? "Saving..." : "Save"}
          </button>

          {saveStatus.state === "success" && (
            <p className="form-message success">Profile updated</p>
          )}
          {saveStatus.state === "failure" && (
            <p className="form-message error">{saveStatus.message}</p>
          )}
        </form>
      </section>
    </main>
  );
}

export default ProfilePage;
