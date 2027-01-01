// OrderPage.tsx (#33, #54, #32, #35) - one order, laid out like screenshot 06
// Address: /orders/:id   e.g. /orders/12
// 1. Loads GET /api/orders/{id} (my order only; someone else's gives 404)
//    and the bell messages from the notification microservice (#136):
//    GET <NOTIFICATIONS_URL>/api/notifications/order/{id}
// 2. Left: the live countdown + "How we worked it out".
//    Right: the 4 status steps + the latest bell message, then the dishes and the delivery details.
// 3. LIVE (#32): keeps a Server-Sent Events connection to GET /api/live/orders open.
//    The moment the Kafka status mover changes this order, the backend sends its id
//    and the page loads both again, so the tick moves straight away without refreshing.
//    It also reloads every 30 seconds, in case the live connection is down.
// 4. NEW (#34): a Cancel order button (2-minute window, or very late); once cancelled,
//    a red "Order cancelled" box with the refund replaces the countdown.
// 5. NEW (#128): the "Track your rider" map under the steps (RiderMap.tsx), once the
//    food is being prepared. The rider moves along the streets with the countdown.
// The Checkout page sends customers here straight after paying, with justPaid = true.

import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { authFetch, NOTIFICATIONS_URL } from "../api"; // CHANGED (#136)
import { listenToOrders } from "../liveOrders";
import type { ApiStatus } from "../api";
import type { OrderDetail, OrderNotification } from "../types";
import Countdown from "../components/Countdown";
import RateOrder from "../components/RateOrder"; // NEW (#38)
import RestaurantRatingsBox from "../components/RestaurantRatingsBox"; // NEW (#38)
import CancelOrder from "../components/CancelOrder"; // NEW (#34)
import RiderMap from "../components/RiderMap"; // NEW (#128)
import { statusBadge, toClock } from "../orderStatus";

import "./OrderPage.css";

const RELOAD_SECONDS = 30; // back-up reload, in case the live connection is down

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

// "07700900123" -> "07700 900123" (easier to read, like screenshot 06)
function toPhone(phone: string): string {
  return phone.length === 11 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;
}

function OrderPage() {
  const { id } = useParams(); // the :id part of the address
  const location = useLocation();
  // true only when we arrived here straight from paying (sent by CheckoutForm)
  const justPaid: boolean = location.state?.justPaid ?? false;

  const [loadStatus, setLoadStatus] = useState<ApiStatus>({ state: "loading" });
  const [order, setOrder] = useState<OrderDetail | null>(null);
  // NEW (#35): the order's bell messages, newest first ([] if there are none yet)
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  // NEW (#38): goes up by 1 after I rate, so the ratings box loads the new average
  const [ratingsKey, setRatingsKey] = useState(0);
  // NEW (#34): goes up by 1 after a cancel, so the order loads again straight away
  const [reloadKey, setReloadKey] = useState(0);

  // Load now, reload whenever the live stream says this order changed, and every
  // RELOAD_SECONDS as a back-up. Cleanup stops the timer and the stream when we leave.
  useEffect(() => {
    async function load() {
      const result = await authFetch(`/api/orders/${id}`);
      setLoadStatus(result.status);
      if (result.status.state === "success") {
        setOrder(result.data as OrderDetail);
        // The bell messages are extra: if they fail to load, the page still works
        // CHANGED (#136): from the notification microservice (port 8001)
        const bell = await authFetch(
          `${NOTIFICATIONS_URL}/api/notifications/order/${id}`,
        );
        if (bell.status.state === "success") {
          setNotifications(bell.data as OrderNotification[]);
        }
      }
    }
    load();
    const timer = setInterval(load, RELOAD_SECONDS * 1000);

    // NEW (#32) LIVE: the shared Server-Sent Events connection (liveOrders.ts, #35).
    // The backend sends an order id (e.g. "12") the moment that order changes in Kafka.
    // If it is THIS order, load it again straight away.
    const stopListening = listenToOrders((orderId) => {
      if (orderId === id) {
        load();
        // The bell message is saved to MongoDB by the notification consumer, which can
        // finish a moment after the status changes: load once more after 1 second
        setTimeout(load, 1000);
      }
    });

    return () => {
      clearInterval(timer);
      stopListening(); // stop listening to live changes when we leave the page
    };
  }, [id, reloadKey]); // NEW (#34): reloadKey changes -> load again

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
  const cancelled = order.status === "cancelled"; // NEW (#34)
  // A step is done if it is before the current one, or if the order is delivered
  const isDone = (index: number) => index < stepNow || delivered;
  // The time under each step: the paid time, then the backend's estimates
  // (~ = "about"). Empty until the order is paid.
  const stepTimes = [
    order.paid_at ? toClock(order.paid_at) : "",
    order.ready_at ? `ready ~${toClock(order.ready_at)}` : "",
    order.pickup_at ? `~${toClock(order.pickup_at)}` : "",
    // NEW (#54): Delivered shows the PROMISED time (same as "Expected at")
    order.promised_at ? `~${toClock(order.promised_at)}` : "",
  ];
  const working = order.working;

  return (
    <main className="page">
      {justPaid && (
        <p className="form-message success order-banner">
          ✓ Order confirmed! Payment of {toPounds(order.breakup.total)}{" "}
          received. Order <strong>#{order.order_number}</strong> has gone to{" "}
          {order.restaurant_name}.
        </p>
      )}

      <div className="order-page">
        {/* LEFT: the countdown and how it was worked out (only once paid) */}
        <section className="order-card countdown-card">
          <h2 className="countdown-title">⚡ SnackTrack countdown ⚡</h2>
          {/* NEW (#34): a cancelled order shows the refund instead of the countdown */}
          {cancelled ? (
            <div className="cancelled-box">
              <div className="big">✕ Order cancelled</div>
              {order.cancelled_at && (
                <div>Cancelled at {toClock(order.cancelled_at)}</div>
              )}
              {order.payment_status === "refunded" && (
                <div>{toPounds(order.breakup.total)} refunded to your card</div>
              )}
            </div>
          ) : order.paid_at && order.estimated_delivery_at ? (
            <>
              {/* The ring AND the line under it ("Expected at", "Delivered at",
                  "Was due"), because both need to know the time right now */}
              <Countdown
                paidAt={order.paid_at}
                promisedAt={order.promised_at ?? order.estimated_delivery_at}
                arriveAt={order.estimated_delivery_at}
                serverTime={order.server_time}
                delivered={delivered}
              />
              {!delivered && (
                <p className="muted small bold">
                  Updates live, no need to refresh
                </p>
              )}
            </>
          ) : (
            <p className="muted">
              The countdown starts once the order is paid.
            </p>
          )}

          {/* NEW (#54): the recipe behind the countdown, in real minutes */}
          {working && !cancelled && (
            <div className="working">
              <div className="working-title">How we worked it out</div>
              <div className="working-row">
                <span>🍳 Longest prep ({working.longest_prep_dish})</span>
                <span>{working.longest_prep_minutes} min</span>
              </div>
              <div className="working-row">
                <span>🛵 Rider pickup</span>
                <span>{working.pickup_minutes} min</span>
              </div>
              <div className="working-row">
                <span>
                  📍{" "}
                  {working.ride_miles !== null
                    ? `Ride, ${working.ride_miles} mi (min 5)`
                    : "Ride (standard time)"}
                </span>
                <span>{working.ride_minutes} min</span>
              </div>
              {/* NEW (#54): the buffer, so the food usually arrives a little early */}
              <div className="working-row">
                <span>⏱️ Buffer, so we arrive early</span>
                <span>+{working.buffer_minutes} min</span>
              </div>
              <div className="working-row total">
                <span>Total</span>
                <span>{working.promise_minutes} min</span>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: steps card on top, then items and delivery side by side */}
        <div className="order-right">
          <section className="order-card">
            <div className="order-card-head">
              <h3>
                Order #{order.order_number} · {order.restaurant_name}
              </h3>
              {/* "●" dot in front of the status, like screenshot 06 */}
              <span className={`badge ${badge.className}`}>● {badge.text}</span>
            </div>

            {/* The 4 steps joined by a line that turns green as each step is done.
                NEW (#34): hidden once cancelled (the order stops moving) */}
            {!cancelled && (
              <ol className="order-steps">
                {STEPS.map((step, index) => (
                  // done = finished (green tick), current = the step we're on now
                  <li
                    key={step.status}
                    className={
                      isDone(index)
                        ? "done"
                        : index === stepNow
                          ? "current"
                          : ""
                    }
                  >
                    <span className="step-dot">
                      {isDone(index) ? "✓" : step.icon}
                    </span>
                    <span className="step-label">{step.label}</span>
                    <span className="step-time">{stepTimes[index]}</span>
                  </li>
                ))}
              </ol>
            )}

            {/* NEW (#35): the newest bell message, written to MongoDB by the Kafka
                notification consumer */}
            {notifications.length > 0 && (
              <div className="bell-message">🔔 {notifications[0].message}</div>
            )}

            {/* NEW (#34): shows itself only when the backend says a cancel is allowed */}
            <CancelOrder
              order={order}
              onCancelled={() => setReloadKey(reloadKey + 1)}
            />
          </section>

          {/* NEW (#128): the live rider map, from "Preparing" until "Delivered" */}
          {["preparing", "out_for_delivery", "delivered"].includes(
            order.status,
          ) && <RiderMap orderId={order.id} status={order.status} />}

          <div className="order-bottom">
            {/* The dishes: "2 × " for more than one, size in brackets,
                prep time chip ("ready" for 0-minute items like crisps and cans) */}
            <section className="order-card">
              <h3>Items</h3>
              {order.items.map((item, index) => (
                <div key={index} className="order-item">
                  <span>
                    {item.quantity > 1 && `${item.quantity} × `}
                    {item.name}
                    {item.size_name && ` (${item.size_name})`}
                  </span>
                  {item.prep_minutes > 0 ? (
                    <span className="tag tag-time">
                      {item.prep_minutes} min
                    </span>
                  ) : (
                    <span className="tag tag-ready">ready</span>
                  )}
                </div>
              ))}
            </section>

            {/* Where it's going and what was paid */}
            <section className="order-card delivery-card">
              <h3>Delivery and payment</h3>
              <div>
                📍 {order.delivery_address_line}
                {order.delivery_city && `, ${order.delivery_city}`}{" "}
                {order.delivery_postcode}
              </div>
              <div>📞 {toPhone(order.phone)}</div>
              <div>💳 Card (test mode) · {toPounds(order.breakup.total)}</div>
              <div className="muted small">
                Items {toPounds(order.breakup.items_subtotal)} · Service{" "}
                {toPounds(order.breakup.service_fee)} · Delivery{" "}
                {toPounds(order.breakup.delivery_fee)}
                {order.breakup.surcharge > 0 &&
                  ` · ${order.breakup.surcharge_label} ${toPounds(order.breakup.surcharge)}`}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* NEW (#38): once delivered, rate the restaurant (left) and see its ratings
          (right), like screenshot 08 */}
      {delivered && (
        <div className="rate-row">
          <RateOrder
            orderId={order.id}
            restaurantName={order.restaurant_name}
            onRated={() => setRatingsKey(ratingsKey + 1)}
          />
          <RestaurantRatingsBox
            restaurantId={order.restaurant_id}
            restaurantName={order.restaurant_name}
            reloadKey={ratingsKey}
          />
        </div>
      )}

      <Link to="/orders">← All my orders</Link>
    </main>
  );
}

export default OrderPage;
