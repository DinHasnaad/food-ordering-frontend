// ProfilePage.tsx
// Shows the logged-in customer's details from GET /api/users/me.
// Uses authFetch, so if the access token has run out it is quietly refreshed first.
// (Editing the profile comes in frontend #5.)

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";

// The parts of the backend's UserOut that we show here
type Profile = {
  full_name: string;
  email: string;
  phone: string | null;
  role: string;
};

function ProfilePage() {
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [profile, setProfile] = useState<Profile | null>(null);

  // Load the profile once, when the page opens
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/users/me");
      setStatus(result.status);
      if (result.status.state === "success") {
        setProfile(result.data as Profile);
      }
    }
    load();
  }, []);

  return (
    <main className="page">
      <h1>My profile</h1>
      {status.state === "loading" && <p className="muted">Loading...</p>}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {profile && (
        <>
          <p>
            <strong>{profile.full_name}</strong>
          </p>
          <p>{profile.email}</p>
          <p>{profile.phone ?? "No phone yet"}</p>
        </>
      )}
    </main>
  );
}

export default ProfilePage;
