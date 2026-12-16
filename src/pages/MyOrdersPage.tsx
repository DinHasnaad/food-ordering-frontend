// MyOrdersPage.tsx (#33) - the list of my orders, newest first (screenshot 07 style).
// Address: /orders   (logged-in customers only)
// Loads GET /api/orders. Each line opens that order's page (/orders/12).

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { OrderSummary } from "../types";
import { statusBadge, toClock, toDay } from "../orderStatus";

import "./MyOrdersPage.css";

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

function MyOrdersPage() {
  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  // Load my orders once, when the page opens
  useEffect(() => {
    async function load() {
      const result = await authFetch("/api/orders");
      setLoadStatus(result.status);
      if (result.status.state === "success") {
        setOrders(result.data as OrderSummary[]);
      }
    }
    load();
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
                    {/* Arrival time, only for orders that are on their way */}
                    {order.estimated_delivery_at &&
                      order.status !== "delivered" &&
                      ` · arriving ~${toClock(order.estimated_delivery_at)}`}
                  </div>
                </div>
                <span className={`badge ${badge.className}`}>{badge.text}</span>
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
