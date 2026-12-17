// Countdown.tsx (#54) - SnackTrack's live delivery countdown (screenshot 06).
// Shows "16:28" (minutes : seconds left) and ticks every second.
// The red ring around it empties as the time runs out.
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

// The ring is an SVG circle. Its outline length (circumference) = 2 x pi x radius.
const RADIUS = 96;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // about 603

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
    end > start ? Math.min(1, Math.max(0, (end - now) / (end - start))) : 0;

  return (
    <div className="countdown-ring">
      {/* Two circles: a light full ring underneath, and the red ring on top.
          strokeDasharray = the outline length; strokeDashoffset hides the part of
          the red ring for the time already gone. rotate(-90) starts it at the top. */}
      <svg width="220" height="220" viewBox="0 0 220 220">
        <circle
          cx="110"
          cy="110"
          r={RADIUS}
          fill="none"
          stroke="#f3e6da"
          strokeWidth="16"
        />
        <circle
          cx="110"
          cy="110"
          r={RADIUS}
          fill="none"
          stroke={delivered ? "#2e7d4f" : "var(--red)"}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={delivered ? 0 : CIRCUMFERENCE * (1 - fractionLeft)}
          transform="rotate(-90 110 110)"
        />
      </svg>
      {/* The middle: the red ⚡ tile, the time, and what it means */}
      <div className="countdown-middle">
        <span className="bolt-tile">⚡</span>
        <span className="countdown-time">{toMinSec(secondsLeft)}</span>
        <span className="countdown-unit">
          {/* NEW (#32): Delivered (from the backend) wins over the clock */}
          {delivered
            ? "delivered, enjoy!"
            : secondsLeft > 0
              ? "min : sec"
              : "arriving now"}
        </span>
      </div>
    </div>
  );
}

export default Countdown;
