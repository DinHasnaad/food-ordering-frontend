// api.ts
// The backend's web address, kept in ONE place.
// Every fetch in the app will use API_URL, e.g. fetch(`${API_URL}/api/auth/login`)
// so when we move to AWS we only change .env, not every page.

// Vite reads .env and only shares variables whose names start with VITE_
// "??" = if VITE_API_URL is missing, use the local backend instead
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
