// api.ts
// Shared code for talking to the backend, used by every page.

// Where the backend runs. Comes from .env (VITE_API_URL), e.g. http://127.0.0.1:8000
export const API_URL: string = import.meta.env.VITE_API_URL;

// NEW (#136): where the notification MICROSERVICE runs (the bell), a separate backend
// program on its own port. Comes from .env (VITE_NOTIFICATIONS_URL), default port 8001.
// Login, refresh and CSRF tokens still come from the main API (API_URL): the notification
// service only CHECKS the same login token.
export const NOTIFICATIONS_URL: string =
  import.meta.env.VITE_NOTIFICATIONS_URL ?? "http://127.0.0.1:8001";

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
      message: "Cannot reach server. Please try again.",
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

// NEW (#12) CSRF TOKEN
// The backend refuses sign up, profile update and log out (403) unless the request
// carries a CSRF token in the "X-CSRF-Token" header. We get one from
// GET /api/auth/csrf-token and keep it here, in memory, for the whole app.
// It lasts 12 hours on the backend; we fetch a fresh one every hour to be safe.
const ONE_HOUR_MS = 60 * 60 * 1000;
let csrfToken = ""; // the token we have now ("" = none yet)
let csrfFetchedAt = 0; // when we got it (milliseconds since 1970)
let csrfLoading: Promise<string> | null = null; // shared, so two callers don't fetch twice

// Gives back a valid token, fetching a new one first if we have none or it is old.
export function getCsrfToken(): Promise<string> {
  const isFresh = csrfToken !== "" && Date.now() - csrfFetchedAt < ONE_HOUR_MS;
  if (isFresh) return Promise.resolve(csrfToken);
  if (csrfLoading === null) {
    csrfLoading = (async () => {
      try {
        const response = await fetch(`${API_URL}/api/auth/csrf-token`);
        const data = (await response.json()) as { csrf_token: string };
        csrfToken = data.csrf_token;
        csrfFetchedAt = Date.now();
      } catch {
        // backend not reachable: keep the old token (if any); the request will show the error
      }
      csrfLoading = null;
      return csrfToken;
    })();
  }
  return csrfLoading;
}

// For HTMX (htmx.ts), which can't wait: the token we have RIGHT NOW,
// and start fetching a fresh one in the background if it is old.
export function csrfTokenNow(): string {
  void getCsrfToken();
  return csrfToken;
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
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": await getCsrfToken(), // NEW (#12): e.g. log out needs it
      },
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

// Swaps the refresh token for a NEW pair of tokens. Returns true if it worked.
// If two requests both find the access token has run out at the same moment,
// they SHARE one refresh (refreshing), because a refresh token only works once.
let refreshing: Promise<boolean> | null = null;

function refreshTokens(): Promise<boolean> {
  if (refreshing === null) {
    refreshing = (async () => {
      const result = await postJson("/api/auth/refresh", {
        refresh_token: localStorage.getItem("refreshToken"),
      });
      if (result.status.state === "success") {
        const tokens = result.data as {
          access_token: string;
          refresh_token: string;
        };
        localStorage.setItem("token", tokens.access_token); // save the NEW pair
        localStorage.setItem("refreshToken", tokens.refresh_token);
        return true;
      }
      return false;
    })();
    refreshing.finally(() => {
      refreshing = null;
    }); // ready for next time
  }
  return refreshing;
}

// SHARED HELPER for calls that need the customer to be LOGGED IN (profile, cart, orders...).
// 1. Sends the access token in the header: "Authorization: Bearer <token>"
// 2. If the backend says 401 (access token ran out), it QUIETLY gets a new pair of tokens
//    with refreshTokens() and tries once more. The customer never notices.
// 3. If the refresh token doesn't work either, it forgets the tokens and tells AuthContext.
// NEW (#136): path can also be a FULL address (starting with "http"), e.g. the notification
// microservice: authFetch(`${NOTIFICATIONS_URL}/api/notifications`). Same token, same refresh.
export async function authFetch(
  path: string,
  options: RequestInit = {},
): Promise<{ status: ApiStatus; data: unknown }> {
  // Small inner function: send the request with whatever access token is saved now
  async function send(): Promise<Response> {
    // NEW (#12): anything that is not a GET may change data, so it carries the CSRF token
    const changesData = (options.method ?? "GET") !== "GET";
    // NEW (#136): a full address is used as it is; a path goes to the main API
    const url = path.startsWith("http") ? path : `${API_URL}${path}`;
    return fetch(url, {
      ...options, // keep method, body etc. from the caller
      headers: {
        ...options.headers,
        Authorization: `Bearer ${localStorage.getItem("token")}`,
        ...(changesData ? { "X-CSRF-Token": await getCsrfToken() } : {}),
      },
    });
  }

  try {
    let response = await send();

    if (response.status === 401) {
      // Access token ran out: try the refresh token
      if (await refreshTokens()) {
        response = await send(); // try the request again
      } else {
        // Refresh token is expired or revoked: the customer must log in again
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        window.dispatchEvent(new Event("auth:expired")); // AuthContext listens for this
        return {
          status: { state: "failure", message: "Please log in again." },
          data: null,
        };
      }
    }

    const text = await response.text();
    const status = toApiStatus(response.status, text);
    const data =
      status.state === "success" && text !== "" ? JSON.parse(text) : null;
    return { status, data };
  } catch {
    return { status: toApiStatus(0, ""), data: null };
  }
}

// SHARED FETCH HELPER for loading PUBLIC data with GET (no login needed),
// e.g. a restaurant's menu. Same idea as postJson: gives back ApiStatus + the JSON.
export async function getJson(
  path: string,
): Promise<{ status: ApiStatus; data: unknown }> {
  try {
    const response = await fetch(`${API_URL}${path}`); // fetch uses GET by default
    const text = await response.text();
    const status = toApiStatus(response.status, text); // e.g. 404 -> "Restaurant not found"
    const data = status.state === "success" ? JSON.parse(text) : null;
    return { status, data };
  } catch {
    // the backend is not running or not reachable
    return { status: toApiStatus(0, ""), data: null };
  }
}
