// Countdown.tsx (#54) - SnackTrack's live delivery countdown.
// Shows "16:28" (minutes : seconds left) and ticks every second.
// The ring around it empties as the time runs out.
//
// Why serverTime? The laptop's clock can be a few minutes wrong. We work out the
// difference between the backend's clock and the laptop's clock ONCE, then use it
// on every tick, so the countdown matches the backend.

import { useEffect, useState } from "react";

type CountdownProps = {
  paidAt: string; // when the countdown started
  arriveAt: string; // estimated_delivery_at
  serverTime: string; // the backend's clock when the order was loaded
  delivered: boolean; // NEW (#32): true once the order's status is "delivered"
};

// 985 seconds -> "16:25"; padStart adds a leading 0: 5 -> "05"
function toMinSec(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function Countdown({
  paidAt,
  arriveAt,
  serverTime,
  delivered,
}: CountdownProps) {
  // How far the laptop's clock is from the backend's (in milliseconds).
  // useState with a function = worked out once, when the component first shows.
  const [clockOffset] = useState(
    () => new Date(serverTime).getTime() - Date.now(),
  );
  // "now" on the backend's clock; changes every second
  const [now, setNow] = useState(() => Date.now() + clockOffset);

  // Tick every second. The cleanup function stops the timer when the page closes.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + clockOffset), 1000);
    return () => clearInterval(timer);
  }, [clockOffset]);

  const start = new Date(paidAt).getTime();
  const end = new Date(arriveAt).getTime();
  const secondsLeft = Math.max(0, Math.round((end - now) / 1000)); // never below 0
  // How much of the time is still left, from 1 (just paid) to 0 (arrived)
  const fractionLeft =
    end > start ? Math.min(1, (end - now) / (end - start)) : 0;

  return (
    <div className="countdown">
      {/* conic-gradient draws the ring: red for the time left, light for the time gone */}
      <div
        className="countdown-ring"
        style={{
          background: `conic-gradient(var(--red) ${Math.max(0, fractionLeft) * 360}deg, var(--line) 0deg)`,
        }}
      >
        <div className="countdown-inner">
          <span className="countdown-bolt">⚡</span>
          <span className="countdown-time">{toMinSec(secondsLeft)}</span>
          <span className="muted">
            {/* NEW (#32): Delivered (from the backend) wins over the clock */}
            {delivered
              ? "delivered, enjoy!"
              : secondsLeft > 0
                ? "min : sec"
                : "arriving now"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default Countdown;
