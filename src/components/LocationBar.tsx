// LocationBar.tsx
// "Where should we deliver?" box at the top of the Home page (#17).
// Two ways to give a location:
//   1. "Use my location": the browser's GEOLOCATION API asks the customer
//      for permission and gives us their latitude and longitude.
//   2. Type a UK postcode: as they type (3+ characters) a drop-down shows
//      matching full postcodes from GET /api/location/postcode-suggestions.
//      "Find" turns the postcode into a location with GET /api/location/postcode.
// When a location is found, it calls onFound(...) so the Home page can save it
// in the cookie and load the restaurants near it.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { DeliveryLocation } from "../location";

// Props = inputs from the Home page
type LocationBarProps = {
  onFound: (location: DeliveryLocation) => void; // a function the bar calls with the location
  askOnOpen: boolean; // true on the first visit: ask for the browser location straight away
};

// The backend's answer for one postcode (backend schema LocationOut)
type PostcodeResult = {
  postcode: string;
  latitude: number;
  longitude: number;
};

function LocationBar({ onFound, askOnOpen }: LocationBarProps) {
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [typed, setTyped] = useState(""); // what is in the postcode box right now
  const [suggestions, setSuggestions] = useState<string[]>([]);

  // Ask the browser for the customer's location.
  // The browser shows its own "Allow / Block" question; the answer comes back later
  // in one of the two functions below (that's why they are "callbacks").
  function requestPosition() {
    navigator.geolocation.getCurrentPosition(
      // 1st function: the customer said Allow
      (position) => {
        setStatus({ state: "idle" });
        onFound({
          label: "your location",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      // 2nd function: they said Block (or it failed). Not a problem: offer the postcode box.
      () => {
        setStatus({
          state: "failure",
          message: "No problem, type your postcode instead.",
        });
      },
    );
  }

  // "Use my location" button pressed
  function askForLocation() {
    // Very old browsers have no geolocation at all
    if (!navigator.geolocation) {
      setStatus({
        state: "failure",
        message: "Please type your postcode instead.",
      });
      return;
    }
    setStatus({ state: "loading" });
    requestPosition();
  }

  // First visit only: ask for the location as soon as the bar appears (#17)
  useEffect(() => {
    if (askOnOpen && navigator.geolocation) requestPosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once, when the bar first appears
  }, []);

  // Runs on every key press in the postcode box
  async function handleTyping(value: string) {
    setTyped(value);
    // Fewer than 3 characters: too many matches, so show no suggestions
    if (value.replaceAll(" ", "").length < 3) {
      setSuggestions([]);
      return;
    }
    // Load matching full postcodes for the drop-down.
    // encodeURIComponent makes "NW1 8" safe in an address (the space becomes %20)
    const result = await getJson(
      `/api/location/postcode-suggestions?q=${encodeURIComponent(value)}`,
    );
    if (result.status.state === "success") {
      setSuggestions(result.data as string[]);
    }
  }

  // "Find" pressed: turn the postcode into a location
  async function handleFind(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    setStatus({ state: "loading" });
    const result = await getJson(
      `/api/location/postcode?postcode=${encodeURIComponent(typed)}`,
    );
    setStatus(result.status); // a wrong postcode shows the backend's "Postcode not found"
    if (result.status.state === "success") {
      const found = result.data as PostcodeResult;
      onFound({
        label: found.postcode,
        latitude: found.latitude,
        longitude: found.longitude,
      });
    }
  }

  return (
    <section className="location-bar">
      <h2>Where should we deliver?</h2>

      <form onSubmit={handleFind} className="location-row">
        {/* list="postcode-list" links this box to the <datalist> below,
            so the browser shows the suggestions as a drop-down */}
        <input
          className="input"
          placeholder="Enter your postcode, e.g. NW1 8AH"
          value={typed}
          onChange={(event) => handleTyping(event.target.value)}
          list="postcode-list"
          autoComplete="off"
        />
        <datalist id="postcode-list">
          {suggestions.map((postcode) => (
            <option key={postcode} value={postcode} />
          ))}
        </datalist>
        <button className="btn-primary" disabled={status.state === "loading"}>
          Find
        </button>
      </form>

      {/* type="button" so it does NOT submit the postcode form */}
      <button type="button" className="link-button" onClick={askForLocation}>
        📍 Use my location
      </button>

      {status.state === "loading" && <p className="muted">Finding you...</p>}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
    </section>
  );
}

export default LocationBar;
