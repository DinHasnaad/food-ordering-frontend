// CancelOrder.tsx (#34) - the "Cancel order" button on an order's page.
// The backend decides IF the order can be cancelled (can_cancel in GET /api/orders/{id}),
// using the same rule as the cancel itself:
//   a) within 2 minutes of paying (cancel_until), while Paid or Preparing, or
//   b) more than 15 minutes past the promised time and still not delivered.
// While the 2-minute window is open, the button shows the time left ("1:42 left")
// and hides itself when the window closes, without reloading the page.
// Pressing it asks "Are you sure?", then POST /api/orders/{id}/cancel.
// After a cancel, onCancelled() tells the page to load the order again
// (it then shows "Cancelled" and the refund).

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { OrderDetail } from "../types";

import "./CancelOrder.css";

const LATE_CANCEL_MINUTES = 15; // same as the backend's LATE_CANCEL_MINUTES

type Props = {
  order: OrderDetail;
  onCancelled: () => void; // called after the cancel and refund worked
};

// 102 seconds -> "1:42"
function toMinSec(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function CancelOrder({ order, onCancelled }: Props) {
  // Same idea as Countdown.tsx: use the BACKEND's clock, in case the laptop clock is wrong
  const [clockOffset] = useState(
    () => new Date(order.server_time).getTime() - Date.now(),
  );
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  const [cancelStatus, setCancelStatus] = useState<ApiStatus>({
    state: "idle",
  });

  // Tick every second, so the "time left" changes and the button hides on time
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + clockOffset), 1000);
    return () => clearInterval(timer);
  }, [clockOffset]);

  if (!order.can_cancel) {
    return null; // the backend says no: no button at all
  }

  // a) seconds left in the 2-minute window (0 or less = the window has closed)
  const windowEnd = order.cancel_until
    ? new Date(order.cancel_until).getTime()
    : 0;
  const secondsLeft = Math.ceil((windowEnd - now) / 1000);
  // b) is the order more than 15 minutes past the promised time?
  const promised = order.promised_at ?? order.estimated_delivery_at;
  const veryLate =
    promised !== null &&
    now > new Date(promised).getTime() + LATE_CANCEL_MINUTES * 60 * 1000;

  // The window closed while the page was open, and the order isn't very late: hide it
  if (secondsLeft <= 0 && !veryLate) {
    return null;
  }

  async function handleCancel() {
    // window.confirm = the browser's own OK / Cancel box
    const sure = window.confirm(
      `Cancel order #${order.order_number}? ` +
        `£${order.breakup.total.toFixed(2)} will go back to your card.`,
    );
    if (!sure) {
      return;
    }
    setCancelStatus({ state: "loading" });
    const result = await authFetch(`/api/orders/${order.id}/cancel`, {
      method: "POST",
    });
    setCancelStatus(result.status);
    if (result.status.state === "success") {
      onCancelled(); // the page loads the order again and shows "Cancelled"
    }
  }

  return (
    <div className="cancel-order">
      <button
        type="button"
        className="cancel-button"
        onClick={handleCancel}
        disabled={cancelStatus.state === "loading"}
      >
        {cancelStatus.state === "loading" ? "Cancelling..." : "Cancel order"}
      </button>
      <span className="muted small">
        {secondsLeft > 0
          ? `Free cancel for ${toMinSec(secondsLeft)}, full refund`
          : "Sorry it's so late. You can cancel for a full refund."}
      </span>
      {cancelStatus.state === "failure" && (
        <p className="form-message error">{cancelStatus.message}</p>
      )}
    </div>
  );
}

export default CancelOrder;
