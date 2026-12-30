// OwnerOrders.tsx (NEW, owner orders) - the "Today's orders" tab on the Owner dashboard
// READ-ONLY: the owner watches orders arrive and move; the status mover (Kafka consumer)
// still moves every order along by the clock, so there are no buttons here.
// 1. Loads GET /api/owner/orders (today's PAID orders of MY restaurants, newest first),
//    or ?restaurant_id=12 when one restaurant is picked in the drop-down.
// 2. LIVE: listens to the shared Server-Sent Events stream (liveOrders.ts). The stream sends
//    the id of ANY order that changes; if it is one of mine (or a new one), load again.
//    Also reloads every 30 seconds, in case the live connection is down.
// 3. Every second: "Ready in 3:40" for orders still in the kitchen (backend clock, like the
//    customer countdown), so the kitchen sees what to finish first.
// 4. Three groups: In the kitchen (paid / preparing), With the rider, Done today.

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import { listenToOrders } from "../liveOrders";
import { toClock } from "../orderStatus";
import type {
  OwnerOrder,
  OwnerOrders as OwnerOrdersData,
  OwnerRestaurant,
} from "./ownerTypes";
import "./OwnerOrders.css";

const RELOAD_SECONDS = 30; // back-up reload, in case the live connection is down

// The groups, in the order a kitchen cares about them
const GROUPS: { title: string; statuses: OwnerOrder["status"][] }[] = [
  { title: "🍳 In the kitchen", statuses: ["paid", "preparing"] },
  { title: "🛵 With the rider", statuses: ["out_for_delivery"] },
  { title: "✓ Done today", statuses: ["delivered", "cancelled"] },
];

const STATUS_TEXT: Record<OwnerOrder["status"], string> = {
  paid: "New",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// 250 seconds -> "4:10"
function toMinSec(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

type Props = {
  restaurants: OwnerRestaurant[]; // for the drop-down
};

function OwnerOrders({ restaurants }: Props) {
  const [data, setData] = useState<OwnerOrdersData | null>(null);
  const [status, setStatus] = useState<ApiStatus>({ state: "loading" });
  const [restaurantId, setRestaurantId] = useState<string>(""); // "" = all my restaurants
  // The backend's clock minus the laptop's clock (a laptop clock can be a few minutes wrong)
  const [clockOffset, setClockOffset] = useState(0);
  // The time now, set by the 1-second ticker below (a function, so Date.now() runs only once)
  const [now, setNow] = useState(() => Date.now());

  // 1 + 2. Load now, again on any live order change, and every RELOAD_SECONDS
  useEffect(() => {
    async function load() {
      const query = restaurantId ? `?restaurant_id=${restaurantId}` : "";
      const result = await authFetch(`/api/owner/orders${query}`);
      setStatus(result.status);
      if (result.status.state === "success") {
        const loaded = result.data as OwnerOrdersData;
        setData(loaded);
        setClockOffset(new Date(loaded.server_time).getTime() - Date.now());
      }
    }
    load();
    const timer = setInterval(load, RELOAD_SECONDS * 1000);
    // The stream only sends order ids (no details), and a NEW order isn't in my list yet,
    // so any change is a reason to load again (one small query)
    const stopListening = listenToOrders(() => load());
    return () => {
      clearInterval(timer);
      stopListening();
    };
  }, [restaurantId]);

  // 3. Tick every second for the "Ready in" times
  useEffect(() => {
    const ticker = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(ticker);
  }, []);

  const serverNow = now + clockOffset;
  const orders = data?.orders ?? [];

  // The time line under each order
  function timeLine(order: OwnerOrder): string {
    if (order.status === "cancelled") {
      return `Cancelled ${order.cancelled_at ? toClock(order.cancelled_at) : ""}`;
    }
    if (
      (order.status === "paid" || order.status === "preparing") &&
      order.ready_at
    ) {
      const left = (new Date(order.ready_at).getTime() - serverNow) / 1000;
      return left > 0
        ? `Ready in ${toMinSec(left)} (by ${toClock(order.ready_at)})`
        : "Ready now, rider on the way";
    }
    if (order.status === "out_for_delivery" && order.pickup_at) {
      return `Picked up ${toClock(order.pickup_at)}`;
    }
    return `Paid ${toClock(order.paid_at)}`;
  }

  return (
    <section className="owner-orders">
      <div className="owner-orders-head">
        <p className="muted">
          Today's paid orders, updated live. Orders move along by themselves.
        </p>
        {restaurants.length > 1 && (
          <select
            value={restaurantId}
            onChange={(event) => setRestaurantId(event.target.value)}
          >
            <option value="">All my restaurants</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      {data !== null && orders.length === 0 && (
        <p className="muted">No orders yet today.</p>
      )}

      {GROUPS.map((group) => {
        const inGroup = orders.filter((order) =>
          group.statuses.includes(order.status),
        );
        if (inGroup.length === 0) return null;
        return (
          <div key={group.title} className="owner-order-group">
            <h3>
              {group.title} <span className="muted">({inGroup.length})</span>
            </h3>
            <div className="owner-order-list">
              {inGroup.map((order) => (
                <article
                  key={order.id}
                  className={`owner-order ${order.status}`}
                >
                  <div className="owner-order-top">
                    <b>#{order.order_number}</b>
                    <span className={`owner-order-badge ${order.status}`}>
                      {STATUS_TEXT[order.status]}
                    </span>
                  </div>
                  {restaurants.length > 1 && (
                    <div className="muted small">{order.restaurant_name}</div>
                  )}
                  <ul>
                    {order.items.map((item, index) => (
                      <li key={index}>
                        <b>{item.quantity} ×</b> {item.name}
                        {item.size_name && ` (${item.size_name})`}
                        <span className="muted small">
                          {" "}
                          · {item.prep_minutes} min
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="owner-order-time">{timeLine(order)}</div>
                  <div className="muted small">
                    Food £{Number(order.items_subtotal).toFixed(2)} · to{" "}
                    {order.delivery_area}
                  </div>
                </article>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default OwnerOrders;
