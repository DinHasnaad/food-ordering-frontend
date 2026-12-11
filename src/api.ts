// api.ts
// Shared code for talking to the backend, used by every page.

// Where the backend runs. Comes from .env (VITE_API_URL), e.g. http://127.0.0.1:8000
export const API_URL: string = import.meta.env.VITE_API_URL;

// UNION TYPE: a request is always in exactly ONE of these 4 states.
// TypeScript only allows "message" when the state is "failure".
export type ApiStatus =
  | { state: "idle" } // nothing sent yet
  | { state: "loading" } // waiting for the backend
  | { state: "success" } // backend said OK (2xx)
  | { state: "failure"; message: string }; // something went wrong, with a message to show

// SHARED FUNCTION: turns the backend's answer (status code + body text)
// into one ApiStatus. Every page uses this, so no page checks "=== 201" itself.
export function toApiStatus(statusCode: number, body: string): ApiStatus {
  // 0 = the request never reached the backend (not running, or blocked)
  if (statusCode === 0) {
    return {
      state: "failure",
      message: "Cannot reach the server. Is the backend running?",
    };
  }
  // 200 to 299 = success (200 OK, 201 Created...)
  if (statusCode >= 200 && statusCode < 300) {
    return { state: "success" };
  }
  // Anything else = failure. FastAPI puts its reason in "detail".
  try {
    const detail = JSON.parse(body).detail;
    if (typeof detail === "string") {
      return { state: "failure", message: detail }; // e.g. "Email already used"
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return { state: "failure", message: detail[0].msg }; // 422: first Pydantic message
    }
  } catch {
    // body was not JSON: fall through to the general message below
  }
  return {
    state: "failure",
    message: "Something went wrong. Please try again.",
  };
}

// SHARED FETCH HELPER for calls that are NOT a form (e.g. Google login, loading data).
// Sends JSON with POST and gives back the ApiStatus plus the backend's JSON reply.
export async function postJson(
  path: string,
  body: unknown,
): Promise<{ status: ApiStatus; data: unknown }> {
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    const status = toApiStatus(response.status, text); // same shared function as the forms
    const data = status.state === "success" ? JSON.parse(text) : null;
    return { status, data };
  } catch {
    // fetch itself failed: the backend is not running or not reachable
    return { status: toApiStatus(0, ""), data: null };
  }
}
