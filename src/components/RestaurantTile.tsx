// RestaurantTile.tsx
// One restaurant on the Home page: picture, name, cuisine, open/closed badge, delivery fee.
// NEW (tile labels): round icons under the description (halal, non-halal, veg, vegan, fish).
// The whole tile is a Link, so clicking anywhere on it opens that restaurant's menu.
// (Called "Tile" so its name doesn't clash with the RestaurantCard TYPE in types.ts.)

import { Link } from "react-router-dom";
import type { RestaurantCard } from "../types";
import RatingBadge from "./RatingBadge"; // NEW (#38)
import { cuisineEmoji } from "../cuisineEmoji";
import { LabelIcons } from "./LabelIcons"; // NEW (tile labels)

// The placeholder emoji for each cuisine now lives in cuisineEmoji.ts (shared with the
// cuisine buttons on the Home page)

type RestaurantTileProps = {
  restaurant: RestaurantCard;
  // NEW (#36): search results pass the dishes that matched; the Home list passes nothing
  // ("?" = optional, so the old <RestaurantTile restaurant={...} /> still works)
  matchingDishes?: string[];
};

function RestaurantTile({ restaurant, matchingDishes }: RestaurantTileProps) {
  return (
    // "closed" class fades the tile a little when the restaurant is closed
    <Link
      to={`/restaurants/${restaurant.id}`}
      className={
        restaurant.is_open ? "restaurant-tile" : "restaurant-tile closed"
      }
    >
      <div className="tile-photo">
        {restaurant.photo_url ? (
          <img src={restaurant.photo_url} alt={restaurant.name} />
        ) : (
          <span>{cuisineEmoji(restaurant.cuisine)}</span>
        )}
      </div>

      {/* NEW (#38): name with "★ 4.3 (27)" (or "New") on the right */}
      <div className="tile-title">
        <h3>{restaurant.name}</h3>
        <RatingBadge
          average={restaurant.rating_average}
          count={restaurant.rating_count}
        />
      </div>
      <p className="muted">{restaurant.description ?? restaurant.cuisine}</p>

      {/* NEW (tile labels): ☪ NH 🌱 VG 🐟, worked out by the backend from the dishes */}
      <LabelIcons labels={restaurant.labels} />

      {/* NEW (#36): which dishes matched the search, e.g. "🔎 Chicken Tikka Wrap" */}
      {matchingDishes && matchingDishes.length > 0 && (
        <p className="tile-matches">🔎 {matchingDishes.join(", ")}</p>
      )}

      {/* NEW (#72): delivery time, only when we know where the customer is.
          Quick ones (20 min or less) get the red ⚡ tag; slower ones say so honestly. */}
      {restaurant.estimated_minutes !== null &&
        (restaurant.is_quick ? (
          <span className="tag tag-time">
            ⚡ ~{restaurant.estimated_minutes} min
          </span>
        ) : (
          <span className="tag tag-slow">
            Takes longer: about {restaurant.estimated_minutes} min
          </span>
        ))}

      <div className="tile-bottom">
        {/* Green "Open until 23:00" or grey "Closed, opens at 17:00" */}
        <span
          className={restaurant.is_open ? "tag tag-open" : "tag tag-closed"}
        >
          {restaurant.open_label}
        </span>
        <span className="muted">
          {/* NEW (#17): distance first, only when we know where the customer is */}
          {restaurant.distance_miles !== null &&
            `${restaurant.distance_miles} miles · `}
          Delivery £{restaurant.delivery_fee.toFixed(2)}
        </span>
      </div>
    </Link>
  );
}

export default RestaurantTile;
