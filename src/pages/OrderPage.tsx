// OrderPage.tsx (#33, #54) - one order
// Address: /orders/:id   e.g. /orders/12
// 1. Loads GET /api/orders/{id} (my order only; someone else's gives 404).
// 2. Shows the live countdown, the 4 status steps, the dishes and the delivery details.
// 3. Loads the order again every 10 seconds, so a new status shows without refreshing.
// The Checkout page sends customers here straight after paying, with justPaid = true.

import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { OrderDetail } from "../types";
import Countdown from "../components/Countdown";
import { statusBadge, toClock } from "../orderStatus";

import "./OrderPage.css";

const RELOAD_SECONDS = 10; // how often to ask the backend for the latest status

// The 4 steps, in order. "status" values match the backend.
const STEPS = [
  { status: "paid", label: "Paid", icon: "✓" },
  { status: "preparing", label: "Preparing", icon: "🍳" },
  { status: "out_for_delivery", label: "Out for delivery", icon: "🛵" },
  { status: "delivered", label: "Delivered", icon: "🏠" },
];

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

function OrderPage() {
  const { id } = useParams(); // the :id part of the address
  const location = useLocation();
  // true only when we arrived here straight from paying (sent by CheckoutForm)
  const justPaid: boolean = location.state?.justPaid ?? false;

  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [order, setOrder] = useState<OrderDetail | null>(null);

  // Load now, then again every RELOAD_SECONDS. Cleanup stops the timer when we leave.
  useEffect(() => {
    async function load() {
      const result = await authFetch(`/api/orders/${id}`);
      setLoadStatus(result.status);
      if (result.status.state === "success") {
        setOrder(result.data as OrderDetail);
      }
    }
    load();
    const timer = setInterval(load, RELOAD_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [id]);

  if (order === null) {
    return (
      <main className="page">
        {loadStatus.state === "failure" ? (
          <>
            <p className="form-message error">{loadStatus.message}</p>
            <Link to="/orders">← Back to My orders</Link>
          </>
        ) : (
          <p className="muted">Loading your order...</p>
        )}
      </main>
    );
  }

  const badge = statusBadge(order);
  // Which step we're on: 0 = Paid ... 3 = Delivered (-1 = not paid yet)
  const stepNow = STEPS.findIndex((step) => step.status === order.status);
  // NEW (#32): Delivered is the LAST step, so once we reach it there is nothing
  // still "in progress": every step, Delivered too, gets a green tick
  const delivered = order.status === "delivered";
  // A step is done if it is before the current one, or if the order is delivered
  const isDone = (index: number) => index < stepNow || delivered;
  // The time under each step: the paid time, then the backend's estimates
  // (~ = "about"). Empty until the order is paid.
  const stepTimes = [
    order.paid_at ? toClock(order.paid_at) : "",
    order.ready_at ? `ready ~${toClock(order.ready_at)}` : "",
    order.pickup_at ? `~${toClock(order.pickup_at)}` : "",
    order.estimated_delivery_at
      ? `~${toClock(order.estimated_delivery_at)}`
      : "",
  ];

  return (
    <main className="page">
      {justPaid && (
        <p className="form-message success order-banner">
          ✓ Order confirmed! Payment of {toPounds(order.breakup.total)}{" "}
          received. Order <strong>{order.order_number}</strong> has gone to{" "}
          {order.restaurant_name}.
        </p>
      )}

      <div className="order-page">
        {/* LEFT: the countdown (only once the order is paid) */}
        <section className="order-card countdown-card">
          <h2 className="countdown-title">⚡ SnackTrack countdown ⚡</h2>
          {order.paid_at && order.estimated_delivery_at ? (
            <>
              <Countdown
                paidAt={order.paid_at}
                arriveAt={order.estimated_delivery_at}
                serverTime={order.server_time}
                delivered={delivered}
              />
              {/* NEW (#32): "Delivered at" once it has arrived, "Expected at" before */}
              <p className="expected">
                {delivered ? "Delivered at" : "Expected at"}{" "}
                {toClock(order.estimated_delivery_at)}
              </p>
              {!delivered && (
                <p className="muted small">Updates live, no need to refresh</p>
              )}
            </>
          ) : (
            <p className="muted">
              The countdown starts once the order is paid.
            </p>
          )}
        </section>

        {/* RIGHT TOP: order number, badge and the 4 steps */}
        <section className="order-card order-steps-card">
          <div className="order-card-head">
            <h2>
              Order {order.order_number} · {order.restaurant_name}
            </h2>
            <span className={`badge ${badge.className}`}>{badge.text}</span>
          </div>

          <ol className="order-steps">
            {STEPS.map((step, index) => (
              // done = finished (green tick), current = the step we're on now
              <li
                key={step.status}
                className={
                  isDone(index) ? "done" : index === stepNow ? "current" : ""
                }
              >
                <span className="step-dot">
                  {isDone(index) ? "✓" : step.icon}
                </span>
                <span className="step-label">{step.label}</span>
                <span className="muted small">{stepTimes[index]}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* BOTTOM LEFT: the dishes with their prep times */}
        <section className="order-card">
          <h2>Items</h2>
          {order.items.map((item, index) => (
            <div key={index} className="order-item">
              <span>
                {item.quantity > 1 && `${item.quantity} × `}
                {item.name}
                {item.size_name && ` (${item.size_name})`}
              </span>
              <span className="prep-chip">{item.prep_minutes} min</span>
            </div>
          ))}
        </section>

        {/* BOTTOM RIGHT: where it's going and what was paid */}
        <section className="order-card">
          <h2>Delivery and payment</h2>
          <p>
            📍 {order.delivery_address_line}
            {order.delivery_city && `, ${order.delivery_city}`}{" "}
            {order.delivery_postcode}
          </p>
          <p>📞 {order.phone}</p>
          <p>💳 Card (test mode) · {toPounds(order.breakup.total)}</p>
          <p className="muted small">
            Items {toPounds(order.breakup.items_subtotal)} · Service{" "}
            {toPounds(order.breakup.service_fee)} · Delivery{" "}
            {toPounds(order.breakup.delivery_fee)}
            {order.breakup.surcharge > 0 &&
              ` · ${order.breakup.surcharge_label} ${toPounds(order.breakup.surcharge)}`}
          </p>
        </section>
      </div>

      <Link to="/orders">← All my orders</Link>
    </main>
  );
}

export default OrderPage;
