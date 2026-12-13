// RestaurantTile.tsx
// One restaurant on the Home page: picture, name, cuisine, open/closed badge, delivery fee.
// The whole tile is a Link, so clicking anywhere on it opens that restaurant's menu.
// (Called "Tile" so its name doesn't clash with the RestaurantCard TYPE in types.ts.)

import { Link } from "react-router-dom";
import type { RestaurantCard } from "../types";

// A placeholder emoji for each cuisine, used until restaurants upload photos
const PLACEHOLDER: Record<string, string> = {
  Wraps: "🌯",
  "Crisps and snacks": "🥔",
  Toasties: "🥪",
  Noodles: "🍜",
  Drinks: "🧃",
  Smoothies: "🍓",
};

type RestaurantTileProps = {
  restaurant: RestaurantCard;
};

function RestaurantTile({ restaurant }: RestaurantTileProps) {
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
          <span>{PLACEHOLDER[restaurant.cuisine] ?? "⚡"}</span>
        )}
      </div>

      <h3>{restaurant.name}</h3>
      <p className="muted">{restaurant.description ?? restaurant.cuisine}</p>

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
