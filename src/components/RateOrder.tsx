// RateOrder.tsx (#38) - "How was Wrap Rapid?" on a delivered order's page (screenshot 08)
// 1. Loads GET /api/orders/{id}/rating: if I already rated this order, shows my stars.
// 2. Otherwise: 5 clickable stars, "What went well?" chips, an optional short review,
//    and Submit rating -> POST /api/orders/{id}/rating.
// 3. After rating, shows my stars instead of the form (one rating per order) and tells
//    the page (onRated) so the restaurant's ratings box can load the new average.

import { useEffect, useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";
import type { Rating } from "../types";

// The words under the stars, e.g. 5 -> "Excellent"
const STAR_WORDS = ["", "Poor", "Okay", "Good", "Very good", "Excellent"];

// The "What went well?" chips. "value" matches the backend's RATING_TAGS.
const TAGS = [
  { value: "fast", label: "⚡ Fast" },
  { value: "hot_and_fresh", label: "🔥 Hot and fresh" },
  { value: "well_packed", label: "📦 Well packed" },
  { value: "order_correct", label: "🎯 Order was correct" },
  { value: "good_value", label: "💷 Good value" },
];

type Props = {
  orderId: number;
  restaurantName: string;
  onRated: () => void; // called after a rating is saved
};

// "★★★★☆" for 4 stars
function starText(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(5 - stars);
}

function RateOrder({ orderId, restaurantName, onRated }: Props) {
  const [myRating, setMyRating] = useState<Rating | null>(null);
  const [loaded, setLoaded] = useState(false); // stops the form flashing before we know
  const [stars, setStars] = useState(0); // 0 = nothing picked yet
  const [hover, setHover] = useState(0); // the star the mouse is over (lights up to it)
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });

  // Have I rated this order already? (null = not yet)
  useEffect(() => {
    async function load() {
      const result = await authFetch(`/api/orders/${orderId}/rating`);
      if (result.status.state === "success") {
        setMyRating(result.data as Rating | null);
      }
      setLoaded(true);
    }
    load();
  }, [orderId]);

  // Click a chip to pick it, click again to un-pick it
  function toggleTag(value: string) {
    setTags(
      tags.includes(value)
        ? tags.filter((tag) => tag !== value)
        : [...tags, value],
    );
  }

  async function submit() {
    if (stars === 0) {
      setStatus({ state: "failure", message: "Please pick 1 to 5 stars." });
      return;
    }
    setStatus({ state: "loading" });
    const result = await authFetch(`/api/orders/${orderId}/rating`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stars, tags, comment }),
    });
    setStatus(result.status); // e.g. failure "You have already rated this order"
    if (result.status.state === "success") {
      setMyRating(result.data as Rating);
      onRated();
    }
  }

  if (!loaded) return null;

  // Already rated: show my stars instead of the form
  if (myRating !== null) {
    return (
      <section className="order-card rate-card">
        <h2>Thanks for rating {restaurantName}!</h2>
        <div className="my-stars">{starText(myRating.stars)}</div>
        <p className="bold">
          {myRating.stars} out of 5 · {STAR_WORDS[myRating.stars]}
        </p>
        {myRating.tags.length > 0 && (
          <div className="rate-tags">
            {TAGS.filter((tag) => myRating.tags.includes(tag.value)).map(
              (tag) => (
                <span key={tag.value} className="rate-tag picked">
                  {tag.label}
                </span>
              ),
            )}
          </div>
        )}
        {myRating.comment && (
          <p className="rate-comment">“{myRating.comment}”</p>
        )}
      </section>
    );
  }

  const shown = hover || stars; // light up to the hovered star, otherwise the picked one
  return (
    <section className="order-card rate-card">
      <h2>How was {restaurantName}?</h2>
      <p className="muted">
        Your rating helps other customers pick a restaurant. You can rate once
        per delivered order.
      </p>

      {/* 5 big stars: hover lights them up, click picks */}
      <div className="rate-stars" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={n <= shown ? "rate-star on" : "rate-star"}
            onMouseEnter={() => setHover(n)}
            onClick={() => setStars(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
          >
            ★
          </button>
        ))}
      </div>
      <p className="bold">
        {shown > 0 ? `${shown} out of 5 · ${STAR_WORDS[shown]}` : "Tap a star"}
      </p>

      <div className="rate-label">What went well?</div>
      <div className="rate-tags">
        {TAGS.map((tag) => (
          <button
            key={tag.value}
            type="button"
            className={
              tags.includes(tag.value) ? "rate-tag picked" : "rate-tag"
            }
            onClick={() => toggleTag(tag.value)}
          >
            {tag.label}
          </button>
        ))}
      </div>

      <label className="rate-label">
        Write a short review (optional)
        <textarea
          className="input rate-textarea"
          maxLength={500}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
      </label>

      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
      <div className="rate-submit">
        <button
          type="button"
          className="btn-rate"
          onClick={submit}
          disabled={status.state === "loading"}
        >
          {status.state === "loading" ? "Saving..." : "Submit rating"}
        </button>
      </div>
    </section>
  );
}

export default RateOrder;
