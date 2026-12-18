// LocationBar.tsx
// "Where should we deliver?" box at the top of the Home page (#17, NEW #71).
// Three ways to give the delivery address:
//   1. Type a POSTCODE and press Find: every address on that postcode is listed
//      (GET /api/location/addresses, Ordnance Survey) and the customer picks their door.
//      While typing, a drop-down suggests full postcodes (postcodes.io, as before).
//   2. Type a FULL ADDRESS ("12 Camden High Street NW1") and press Find: Ordnance Survey finds the
//      exact doorstep (GET /api/location/address).
//   3. "Use my location": the browser gives latitude/longitude and Ordnance Survey turns it into
//      the nearest real address (GET /api/location/reverse), so we never just say "your location".
// When an address is chosen, it calls onFound(...) so the Home page can save it in the
// cookie and load the restaurants near it.

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { getJson } from "../api";
import type { ApiStatus } from "../api";
import type { DeliveryLocation } from "../location";

// Props = inputs from the Home page
type LocationBarProps = {
  onFound: (location: DeliveryLocation) => void; // a function the bar calls with the address
  askOnOpen: boolean; // true on the first visit: ask for the browser location straight away
};

// One exact address from the backend (backend schema AddressOut)
type Address = {
  address_line: string; // "12 Camden High Street"
  city: string | null;
  postcode: string;
  latitude: number;
  longitude: number;
  formatted_address: string; // "12 Camden High Street, London, NW1 0JH"
};

// The backend's answer for a postcode only (backend schema LocationOut)
type PostcodeResult = {
  postcode: string;
  latitude: number;
  longitude: number;
};

// A UK postcode on its own, e.g. "NW1 8AH" or "nw18ah"
const POSTCODE_ONLY = /^[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][A-Z]{2}$/i;

// An exact address -> what we remember in the cookie
function toLocation(address: Address): DeliveryLocation {
  return {
    label: address.address_line,
    latitude: address.latitude,
    longitude: address.longitude,
    address_line: address.address_line,
    city: address.city,
    postcode: address.postcode,
  };
}

function LocationBar({ onFound, askOnOpen }: LocationBarProps) {
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [typed, setTyped] = useState(""); // what is in the box right now
  const [suggestions, setSuggestions] = useState<string[]>([]);
  // NEW (#71): every address on the postcode, for the customer to pick (empty = none shown)
  const [choices, setChoices] = useState<Address[]>([]);

  // Ask the browser for the customer's location.
  // The browser shows its own "Allow / Block" question; the answer comes back later
  // in one of the two functions below (that's why they are "callbacks").
  function requestPosition() {
    navigator.geolocation.getCurrentPosition(
      // 1st function: the customer said Allow -> turn the point into a real address
      async (position) => {
        const { latitude, longitude } = position.coords;
        const result = await getJson(
          `/api/location/reverse?lat=${latitude}&lng=${longitude}`,
        );
        setStatus({ state: "idle" });
        if (result.status.state === "success") {
          onFound(toLocation(result.data as Address));
        } else {
          // OS is down or found nothing: still use the point (as before #71)
          onFound({ label: "your location", latitude, longitude });
        }
      },
      // 2nd function: they said Block (or it failed). Not a problem: offer the box.
      () => {
        setStatus({
          state: "failure",
          message: "No problem, type your postcode or address instead.",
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
        message: "Please type your postcode or address instead.",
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

  // Runs on every key press in the box
  async function handleTyping(value: string) {
    setTyped(value);
    setChoices([]); // typing again hides the old address list
    // Postcode suggestions only while it still looks like the start of a postcode
    // (3+ characters, no spaces inside words like "12 Camden")
    const looksLikePostcode = /^[A-Z]{1,2}[0-9]/i.test(value.trim());
    if (!looksLikePostcode || value.replaceAll(" ", "").length < 3) {
      setSuggestions([]);
      return;
    }
    // encodeURIComponent makes "NW1 8" safe in an address (the space becomes %20)
    const result = await getJson(
      `/api/location/postcode-suggestions?q=${encodeURIComponent(value)}`,
    );
    if (result.status.state === "success") {
      setSuggestions(result.data as string[]);
    }
  }

  // NEW (#71): a postcode on its own -> list every address on it.
  // If the list isn't working (503), fall back to the postcode's area, as before #71.
  async function findPostcode(postcode: string) {
    const list = await getJson(
      `/api/location/addresses?postcode=${encodeURIComponent(postcode)}`,
    );
    if (list.status.state === "success") {
      setStatus({ state: "idle" });
      setChoices(list.data as Address[]);
      return;
    }
    if (
      list.status.state === "failure" &&
      list.status.message.includes("not found")
    ) {
      setStatus(list.status); // "Postcode not found"
      return;
    }
    const area = await getJson(
      `/api/location/postcode?postcode=${encodeURIComponent(postcode)}`,
    );
    setStatus(area.status);
    if (area.status.state === "success") {
      const found = area.data as PostcodeResult;
      onFound({
        label: found.postcode,
        latitude: found.latitude,
        longitude: found.longitude,
        postcode: found.postcode,
      });
    }
  }

  // NEW (#71): a full address -> Ordnance Survey finds the exact doorstep.
  // The backend's message says what's wrong, e.g. "Please add your door number..."
  async function findAddress(text: string) {
    const result = await getJson(
      `/api/location/address?q=${encodeURIComponent(text)}`,
    );
    setStatus(result.status);
    if (result.status.state === "success") {
      onFound(toLocation(result.data as Address));
    }
  }

  // "Find" pressed
  async function handleFind(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    const text = typed.trim();
    if (text.length === 0) return;
    setStatus({ state: "loading" });
    setSuggestions([]);
    if (POSTCODE_ONLY.test(text)) {
      await findPostcode(text);
    } else {
      await findAddress(text);
    }
  }

  // NEW (#71): the customer picked their door from the list
  function handlePick(index: string) {
    const picked = choices[Number(index)];
    if (picked) onFound(toLocation(picked));
  }

  return (
    <section className="location-bar">
      <h2>Where should we deliver?</h2>

      <form onSubmit={handleFind} className="location-row">
        {/* list="postcode-list" links this box to the <datalist> below,
            so the browser shows the postcode suggestions as a drop-down */}
        <input
          className="input"
          placeholder="Postcode or full address, e.g. NW1 0JH or 12 Camden High Street NW1"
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

      {/* NEW (#71): every address on the postcode; picking one chooses it */}
      {choices.length > 0 && (
        <select
          className="input address-choices"
          defaultValue=""
          onChange={(event) => handlePick(event.target.value)}
        >
          <option value="" disabled>
            Pick your address ({choices.length} found)
          </option>
          {choices.map((address, index) => (
            <option key={address.formatted_address} value={index}>
              {address.address_line}
            </option>
          ))}
        </select>
      )}

      {/* type="button" so it does NOT submit the form */}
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
