// location.ts
// Remembers WHERE the customer wants food delivered (#17), in a COOKIE for 30 days,
// so a returning visit goes straight to "restaurants near me" without asking again.
// A cookie is a small piece of text the browser keeps for this website.

// What we remember: a label to show ("NW1 8AH" or "your location") and the map point
export type DeliveryLocation = {
  label: string;
  latitude: number;
  longitude: number;
};

const COOKIE_NAME = "snacktrack_location";
const THIRTY_DAYS_IN_SECONDS = 30 * 24 * 60 * 60;

// Save the location. JSON.stringify turns the object into text;
// encodeURIComponent makes that text safe inside a cookie (no ; or spaces).
// max-age = how many seconds the browser keeps it. path=/ = for every page.
export function saveLocation(location: DeliveryLocation) {
  const value = encodeURIComponent(JSON.stringify(location));
  document.cookie = `${COOKIE_NAME}=${value}; max-age=${THIRTY_DAYS_IN_SECONDS}; path=/; SameSite=Lax`;
}

// Read the location back, or null if there is none (first visit, or more than 30 days ago)
export function loadLocation(): DeliveryLocation | null {
  // document.cookie is ONE text with every cookie: "a=1; snacktrack_location=...; b=2"
  // so we split it into parts and look for ours
  const part = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`));
  if (!part) return null;
  try {
    const text = decodeURIComponent(part.substring(COOKIE_NAME.length + 1));
    return JSON.parse(text) as DeliveryLocation;
  } catch {
    return null; // the cookie was damaged: act as if there is none
  }
}

// Forget the location ("Change" button). max-age=0 tells the browser to delete it now.
export function clearLocation() {
  document.cookie = `${COOKIE_NAME}=; max-age=0; path=/`;
}
