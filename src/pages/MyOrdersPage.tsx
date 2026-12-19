// MyOrdersPage.tsx (#33) - the list of my orders, newest first (screenshot 07 style).
// Address: /orders   (logged-in customers only)
// Loads GET /api/orders. Each line opens that order's page (/orders/12).
// LIVE (#32): reloads the list the moment ANY order changes (Server-Sent Events from
// GET /api/live/orders), and every 30 seconds as a back-up.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../api";
import { listenToOrders } from "../liveOrders";
import type { ApiStatus } from "../api";
import type { OrderSummary } from "../types";
import { statusBadge, toClock, toDay } from "../orderStatus";

import "./MyOrdersPage.css";

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

// Back-up reload, in case the live connection is down (#32)
const RELOAD_SECONDS = 30;

function MyOrdersPage() {
  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  // Load my orders now, again whenever the live stream says an order changed, and every
  // RELOAD_SECONDS as a back-up, so the badges change (Paid -> Preparing -> ...) without F5.
  // Cleanup stops the timer and the stream when we leave.
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/orders");
      setLoadStatus(result.status);
      if (result.status.state === "success") {
        setOrders(result.data as OrderSummary[]);
      }
    }
    load();
    const timer = setInterval(load, RELOAD_SECONDS * 1000);

    // NEW (#32) LIVE: the shared Server-Sent Events connection (liveOrders.ts, #35).
    // The backend sends an order id the moment any order changes in Kafka. It may be
    // someone else's order, so we just reload MY list (GET /api/orders only returns mine).
    const stopListening = listenToOrders(() => load());

    return () => {
      clearInterval(timer);
      stopListening(); // stop listening to live changes when we leave the page
    };
  }, []);

  return (
    <main className="page">
      <h1>My orders</h1>

      {loadStatus.state === "loading" && <p className="muted">Loading...</p>}
      {loadStatus.state === "failure" && (
        <p className="form-message error">{loadStatus.message}</p>
      )}

      {/* No orders yet */}
      {loadStatus.state === "success" && orders.length === 0 && (
        <p>
          You haven't ordered yet. <Link to="/">Browse restaurants</Link>
        </p>
      )}

      {orders.length > 0 && (
        <div className="orders-list">
          {orders.map((order) => {
            const badge = statusBadge(order);
            return (
              // The whole line is a link to the order's own page
              <Link
                key={order.id}
                to={`/orders/${order.id}`}
                className="orders-row"
              >
                <div>
                  <strong>
                    {order.restaurant_name} · {order.order_number}
                  </strong>
                  <div className="muted small">
                    {toDay(order.created_at)} {toClock(order.created_at)}
                    {/* Arrival time (the PROMISED time, #54), only for orders on their way */}
                    {order.promised_at &&
                      order.status !== "delivered" &&
                      order.status !== "cancelled" && // NEW (#34)
                      ` · arriving ~${toClock(order.promised_at)}`}
                  </div>
                  {/* NEW (#38): a delivered order shows my stars, or asks for a rating
                      (the rating card is on the order's own page) */}
                  {order.status === "delivered" &&
                    (order.my_stars !== null ? (
                      <div className="my-stars-small">
                        {"★".repeat(order.my_stars)}
                        {"☆".repeat(5 - order.my_stars)}
                      </div>
                    ) : (
                      <div className="rate-link">★ Rate this order</div>
                    ))}
                </div>
                <span className="badges">
                  <span className={`badge ${badge.className}`}>
                    {badge.text}
                  </span>
                  {/* NEW (#34): the money went back to the card */}
                  {order.payment_status === "refunded" && (
                    <span className="badge badge-blue">Refunded</span>
                  )}
                </span>
                <span className="orders-total">{toPounds(order.total)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default MyOrdersPage;
