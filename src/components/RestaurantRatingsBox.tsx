// RestaurantRatingsBox.tsx (#38) - "Wrap Rapid ratings" box (screenshot 08):
// the big average, the stars, how many ratings, and a bar for each of 5★ to 1★.
// Loads GET /api/restaurants/{id}/ratings (no login needed).
// "reloadKey" changes after I rate, so the box loads the new average.

import { useEffect, useState } from "react";
import { getJson } from "../api";
import type { RestaurantRatings } from "../types";

type Props = {
  restaurantId: number;
  restaurantName: string;
  reloadKey: number;
};

function RestaurantRatingsBox({
  restaurantId,
  restaurantName,
  reloadKey,
}: Props) {
  const [ratings, setRatings] = useState<RestaurantRatings | null>(null);

  useEffect(() => {
    async function load() {
      const result = await getJson(`/api/restaurants/${restaurantId}/ratings`);
      if (result.status.state === "success") {
        setRatings(result.data as RestaurantRatings);
      }
    }
    load();
  }, [restaurantId, reloadKey]);

  if (ratings === null) return null;

  return (
    <section className="order-card ratings-box">
      <h3>{restaurantName} ratings</h3>
      {ratings.average === null ? (
        <p className="muted">No ratings yet. Be the first!</p>
      ) : (
        <>
          <div className="ratings-head">
            <span className="ratings-average">
              {ratings.average.toFixed(1)}
            </span>
            <div>
              <div className="ratings-stars">
                {"★".repeat(Math.round(ratings.average))}
                {"☆".repeat(5 - Math.round(ratings.average))}
              </div>
              <div className="muted">
                {ratings.count} rating{ratings.count === 1 ? "" : "s"}
              </div>
            </div>
          </div>
          {/* One bar per star: its width = that star's share of all ratings */}
          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratings.by_stars[star] ?? 0;
            return (
              <div key={star} className="ratings-bar-row">
                <span>{star}★</span>
                <div className="ratings-bar">
                  <div style={{ width: `${(count / ratings.count) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

export default RestaurantRatingsBox;
