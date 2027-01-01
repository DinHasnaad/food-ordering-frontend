// Bell.tsx (#35) - the 🔔 in the top menu (logged-in customers only)
// 1. Loads GET /api/notifications from the notification MICROSERVICE (port 8001, #136):
//    the red number (unread) + my latest notifications.
// 2. Loads again when the live connection says an order changed (1 second later, because
//    the Kafka notification consumer saves the message to MongoDB a moment after the
//    status changes), and every 30 seconds as a back-up.
// 3. Clicking the bell opens the list, newest first. Opening it sends
//    POST /api/notifications/read, so the red number goes back to 0.
// 4. Each notification links to its order's page. Clicking outside closes the list.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { authFetch, NOTIFICATIONS_URL } from "../api"; // CHANGED (#136)
import { listenToOrders } from "../liveOrders";
import { toClock } from "../orderStatus";
import type { Bell as BellData } from "../types";

import "./Bell.css";

// Back-up reload, in case the live connection is down
const RELOAD_SECONDS = 30;

function Bell() {
  const [bell, setBell] = useState<BellData>({
    unread_count: 0,
    notifications: [],
  });
  const [open, setOpen] = useState(false); // is the list showing?
  const boxRef = useRef<HTMLDivElement>(null); // the bell + its list, to spot clicks outside

  // Load now, after every live order change, and every RELOAD_SECONDS
  useEffect(() => {
    async function load() {
      // CHANGED (#136): the bell now comes from the notification microservice (port 8001)
      const result = await authFetch(`${NOTIFICATIONS_URL}/api/notifications`);
      if (result.status.state === "success") {
        setBell(result.data as BellData);
      }
    }
    load();
    const timer = setInterval(load, RELOAD_SECONDS * 1000);
    const stopListening = listenToOrders(() => setTimeout(load, 1000));
    return () => {
      clearInterval(timer);
      stopListening();
    };
  }, []);

  // Close the list when the customer clicks anywhere outside it
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Open or close the list. Opening it marks everything as read (count -> 0).
  // The list keeps showing which ones were new until it is loaded again.
  async function toggle() {
    const opening = !open;
    setOpen(opening);
    if (opening && bell.unread_count > 0) {
      setBell({ ...bell, unread_count: 0 });
      await authFetch(`${NOTIFICATIONS_URL}/api/notifications/read`, {
        method: "POST",
      });
    }
  }

  return (
    <div className="bell" ref={boxRef}>
      <button
        type="button"
        className="bell-button"
        onClick={toggle}
        aria-label={`Notifications, ${bell.unread_count} unread`}
      >
        🔔
        {/* The red number only when something is unread */}
        {bell.unread_count > 0 && (
          <span className="bell-count">{bell.unread_count}</span>
        )}
      </button>

      {open && (
        <div className="bell-list">
          <h3>Notifications</h3>
          {bell.notifications.length === 0 && (
            <p className="muted bell-empty">No notifications yet.</p>
          )}
          {bell.notifications.map((note) => (
            <Link
              // MongoDB has no number id here, so order + time make the key
              key={`${note.order_number}-${note.created_at}`}
              to={`/orders/${note.order_id}`}
              className={note.read ? "bell-item" : "bell-item unread"}
              onClick={() => setOpen(false)}
            >
              <span>{note.message}</span>
              <small>
                {toClock(note.created_at)} · {note.order_number}
              </small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default Bell;
