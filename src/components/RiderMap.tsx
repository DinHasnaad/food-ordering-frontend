// RiderMap.tsx (#128 live rider map) - the "Track your rider" card on the order page
// 1. Loads GET /api/orders/{id}/map: restaurant, the customer's door and the route
//    (planned ONCE by the backend when the order was paid, along real streets).
//    It loads again whenever the order's status changes (the page passes the status in).
// 2. Draws a real street map with Leaflet (a map library). The map pictures (tiles) come
//    from Ordnance Survey THROUGH our backend (/api/map/tiles/...), so the OS key stays secret.
// 3. Every second it works out where the rider is from the clock (riderPosition.ts):
//    waiting at the restaurant before pickup, moving along the route until the delivery
//    time, then at the door. Travelled part of the route = solid line, the rest = dotted.
// The rider is SIMULATED from the countdown times; a real rider app would send GPS points.

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { API_URL, authFetch } from "../api";
import type { OrderMap } from "../types";
import { rideFraction, splitRoute } from "../riderPosition";
import { toClock } from "../orderStatus";

import "./RiderMap.css";

// Zoom 7-16 only: the free OS OpenData levels (the backend refuses 17+, which cost money)
const MIN_ZOOM = 7;
const MAX_ZOOM = 16;
const RED = "#b3341c";

// A round marker with an emoji inside (Leaflet "divIcon" = a marker made of HTML)
function emojiIcon(emoji: string, className: string): L.DivIcon {
  return L.divIcon({
    html: `<span>${emoji}</span>`,
    className: `map-marker ${className}`,
    iconSize: [44, 44],
    iconAnchor: [22, 22], // the middle of the circle sits on the point
  });
}

type Props = {
  orderId: number;
  status: string; // when this changes, the map loads again
};

function RiderMap({ orderId, status }: Props) {
  const [mapData, setMapData] = useState<OrderMap | null>(null);
  const [milesLeft, setMilesLeft] = useState<number | null>(null);
  // false = the rider is still waiting at the restaurant (before pickup time)
  const [pickedUp, setPickedUp] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null); // the <div> Leaflet draws into

  // 1. Load the map data now and whenever the status changes
  useEffect(() => {
    async function load() {
      const result = await authFetch(`/api/orders/${orderId}/map`);
      if (result.status.state === "success") {
        setMapData(result.data as OrderMap);
      }
    }
    load();
  }, [orderId, status]);

  // 2 + 3. Draw the map and move the rider every second
  useEffect(() => {
    if (
      !mapData ||
      !mapData.customer ||
      mapData.route.length < 2 ||
      !boxRef.current
    ) {
      return;
    }
    const route = mapData.route;
    // scrollWheelZoom off: scrolling down the page shouldn't zoom the map by accident
    const map = L.map(boxRef.current, {
      scrollWheelZoom: false,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    });
    L.tileLayer(`${API_URL}/api/map/tiles/{z}/{x}/{y}.png`, {
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      // OS licence: this line must be shown on the map
      attribution:
        "Contains OS data © Crown copyright and database rights 2026",
    }).addTo(map);
    // Zoom so the whole route fits, with some space round the edge
    map.fitBounds(L.latLngBounds(route), {
      padding: [50, 50],
      maxZoom: MAX_ZOOM,
    });

    const restaurant = mapData.restaurant;
    const customer = mapData.customer;
    L.marker([restaurant.lat, restaurant.lng], {
      icon: emojiIcon("🥡", "restaurant"),
    })
      .bindTooltip(restaurant.label, {
        permanent: true,
        direction: "top",
        offset: [0, -22],
      })
      .addTo(map);
    L.marker([customer.lat, customer.lng], { icon: emojiIcon("🏠", "home") })
      .bindTooltip(customer.label, {
        permanent: true,
        direction: "top",
        offset: [0, -22],
      })
      .addTo(map);

    // The remaining part dotted and faded, the travelled part solid on top of it
    const remainingLine = L.polyline([], {
      color: RED,
      weight: 6,
      opacity: 0.5,
      dashArray: "2 12",
    }).addTo(map);
    const travelledLine = L.polyline([], { color: RED, weight: 6 }).addTo(map);
    const rider = L.marker(route[0], {
      icon: emojiIcon("🛵", "rider"),
      zIndexOffset: 1000,
    }).addTo(map);

    // The laptop's clock can be a few minutes wrong: use the backend's clock instead
    // (same idea as Countdown.tsx)
    const clockOffset = new Date(mapData.server_time).getTime() - Date.now();

    function moveRider() {
      if (!mapData?.pickup_at || !mapData.estimated_delivery_at) return;
      const now = Date.now() + clockOffset;
      const fraction =
        mapData.status === "delivered"
          ? 1
          : rideFraction(mapData.pickup_at, mapData.estimated_delivery_at, now);
      setPickedUp(now >= new Date(mapData.pickup_at).getTime());
      const {
        rider: point,
        travelled,
        remaining,
      } = splitRoute(route, fraction);
      rider.setLatLng(point);
      travelledLine.setLatLngs(travelled);
      remainingLine.setLatLngs(remaining);
      setMilesLeft(
        mapData.route_miles !== null
          ? mapData.route_miles * (1 - fraction)
          : null,
      );
    }
    moveRider();
    const timer = setInterval(moveRider, 1000);

    // Cleanup: stop the timer and remove the map when the page closes or the data reloads
    return () => {
      clearInterval(timer);
      map.remove();
    };
  }, [mapData]);

  // No map for this order (old order, postcode not found, or not planned yet)
  if (!mapData || !mapData.customer || mapData.route.length < 2) {
    return null;
  }

  // What the rider card says
  let riderText: string;
  if (mapData.status === "delivered") {
    riderText = "Delivered to your door";
  } else if (!pickedUp && mapData.pickup_at) {
    riderText = `Waiting at ${mapData.restaurant.label} · picks up ~${toClock(mapData.pickup_at)}`;
  } else {
    riderText =
      milesLeft !== null
        ? `E-bike · ${milesLeft.toFixed(1)} mi to go`
        : "E-bike · on the way";
  }

  return (
    <section className="order-card map-card">
      <div className="map-head">
        <h3>🗺️ Track your rider</h3>
        {mapData.status !== "delivered" && (
          <span className="map-live">
            <i></i>LIVE · moves with the countdown
          </span>
        )}
      </div>
      <div className="map-box" ref={boxRef}></div>
      <div className="rider-card">
        <div className="rider-avatar">🧑</div>
        <div>
          <b>Your rider</b>
          <div className="muted small">{riderText}</div>
        </div>
      </div>
      {/* Honest about the fallback: the route service was down, so it's a straight line */}
      {mapData.route_source === "straight" && (
        <div className="map-note muted small">
          Route as the crow flies (street route not available)
        </div>
      )}
    </section>
  );
}

export default RiderMap;
