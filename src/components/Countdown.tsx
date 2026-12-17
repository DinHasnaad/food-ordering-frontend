// Countdown.tsx (#54) - SnackTrack's live delivery countdown (screenshot 06).
// Shows "16:28" (minutes : seconds left) and ticks every second.
// The red ring around it empties as the time runs out.
//
// The ring has 4 states (rule-based: the times were saved at payment and never change):
//   1. counting  - red ring, "16:28 min : sec", "Expected at 12:49"
//   2. arriving  - in the last minute before the rider arrives: "Arriving now"
//   3. late      - the promised time has passed but it isn't delivered: AMBER ring,
//                  "Running a little late" (only what is SHOWN changes, never the time)
//   4. delivered - GREEN full ring with a tick, "Delivered at 12:47, 2 min early ✓"
//
// Two times from the backend:
//   promisedAt = what we PROMISE the customer (arrival + a 2 minute buffer); the ring counts to this
//   arriveAt   = when the rider really arrives (estimated_delivery_at); 2 minutes earlier
//
// Why serverTime? The laptop's clock can be a few minutes wrong. We work out the
// difference between the backend's clock and the laptop's clock ONCE, then use it
// on every tick, so the countdown matches the backend.

import { useEffect, useState } from "react";
import { toClock } from "../orderStatus";

type CountdownProps = {
  paidAt: string; // when the countdown started
  promisedAt: string; // NEW: promised_at, the time shown to the customer (with the buffer)
  arriveAt: string; // estimated_delivery_at, when the rider really arrives
  serverTime: string; // the backend's clock when the order was loaded
  delivered: boolean; // true once the order's status is "delivered"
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
  promisedAt,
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
  const promised = new Date(promisedAt).getTime();
  const arrive = new Date(arriveAt).getTime();
  const secondsLeft = Math.max(0, Math.round((promised - now) / 1000)); // never below 0
  // How much of the time is still left, from 1 (just paid) to 0 (promised time reached)
  const fractionLeft =
    promised > start
      ? Math.min(1, Math.max(0, (promised - now) / (promised - start)))
      : 0;

  // Which of the 4 states we are in. Delivered (from the backend) always wins.
  const late = !delivered && now > promised; // past the promise, not delivered
  // "Arriving now" in the last minute before the rider arrives. With a fast demo speed the
  // whole order takes about a minute, so we use the last 10% of the time if that is shorter.
  const arrivingWindow = Math.min(60 * 1000, (promised - start) * 0.1);
  const arriving = !delivered && !late && now >= arrive - arrivingWindow;
  // How many whole minutes early it arrived (the buffer), e.g. 2
  const minutesEarly = Math.round((promised - arrive) / 60000);

  // The ring's colour and how much of it is filled
  let ringColour = "var(--red)"; // red while counting down
  let ringOffset = CIRCUMFERENCE * (1 - fractionLeft); // hides the time already gone
  if (delivered) {
    ringColour = "#2e7d4f" /* green */;
    ringOffset = 0; // full green ring
  } else if (late) {
    ringColour = "#e8a33a" /* amber */;
    ringOffset = 0; // full amber ring: calm, not alarming
  }

  return (
    <>
      <div className="countdown-ring">
        {/* Two circles: a light full ring underneath, and the coloured ring on top.
            strokeDasharray = the outline length; strokeDashoffset hides part of it.
            rotate(-90) starts it at the top. */}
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
            stroke={ringColour}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={ringOffset}
            transform="rotate(-90 110 110)"
          />
        </svg>

        {/* The middle of the ring: what it shows depends on the state */}
        <div className="countdown-middle">
          {delivered ? (
            <>
              <span className="countdown-tick">✓</span>
              <span className="countdown-unit">delivered, enjoy!</span>
            </>
          ) : late ? (
            <span className="countdown-words late">
              Running a<br />
              little late
            </span>
          ) : arriving ? (
            <>
              <span className="bolt-tile">⚡</span>
              <span className="countdown-words">Arriving now</span>
            </>
          ) : (
            <>
              <span className="bolt-tile">⚡</span>
              <span className="countdown-time">{toMinSec(secondsLeft)}</span>
              <span className="countdown-unit">min : sec</span>
            </>
          )}
        </div>
      </div>

      {/* The line under the ring */}
      {delivered ? (
        <p className="expected">
          Delivered at {toClock(arriveAt)}
          {minutesEarly >= 1
            ? `, ${minutesEarly} min early ✓`
            : ", ahead of time ✓"}
        </p>
      ) : late ? (
        <p className="expected">Was due {toClock(promisedAt)}</p>
      ) : (
        <p className="expected">Expected at {toClock(promisedAt)}</p>
      )}
    </>
  );
}

export default Countdown;
