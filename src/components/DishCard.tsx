// DishCard.tsx
// One dish on the Menu page: picture, name, price, tags and the Add button.
// NEW (menu polish, screenshot 02): "from £5.49" for dishes with sizes, joined size
// buttons that show their prices, allergens in red ("No listed allergens" when none),
// an emoji that fits the dish on a coloured background, and a "compact" look
// (picture on top, round + button) for starters, desserts and drinks.
// It is a separate component so the Menu page stays short, and so we can
// reuse the same card later (e.g. dishes on the Home page).

import { useState } from "react"; // NEW (#3): remembers which size is picked
import { useLocation, useNavigate } from "react-router-dom"; // NEW (#6)
import type { MenuItem } from "../types";
import { useAuth } from "../context/AuthContext"; // NEW (#6)
import { savePendingAdd, useCart } from "../context/CartContext"; // NEW (#6)
// NEW (#42): the placeholder emoji and the "Ready now" / "5 min" text now live in
// dishLabels.ts, because the Home page's "Ready fast near you" row uses them too
import {
  allergenLabel,
  dishEmoji,
  photoColour,
  prepLabel,
} from "../dishLabels";

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

// Props = the inputs this component receives from its parent (MenuPage)
type DishCardProps = {
  dish: MenuItem;
  restaurantOpen: boolean; // NEW (#28): false = restaurant closed, so nothing can be added
  // NEW (menu polish): true = the small card (starters, desserts, drinks); "?" = optional
  compact?: boolean;
};

function DishCard({ dish, restaurantOpen, compact = false }: DishCardProps) {
  // NEW (#28): the dish can be added only if it is available AND the restaurant is open
  const canAdd = dish.is_available && restaurantOpen;

  // NEW (#3): which size is picked, by its position in dish.sizes (0 = the first, smallest)
  const [sizeIndex, setSizeIndex] = useState(0);
  // CHANGED (menu polish): the price at the top. With sizes it is "from" the cheapest
  // (the first size); each size button shows its own price (screenshot 02).
  const hasSizes = dish.sizes.length > 0;
  const priceText = hasSizes
    ? `from ${toPounds(dish.sizes[0].price)}`
    : toPounds(dish.price);

  // NEW (menu polish): the card's CSS classes, e.g. "dish-card compact sold-out"
  const cardClass = [
    "dish-card",
    compact ? "compact" : "",
    dish.is_available ? "" : "sold-out",
  ]
    .filter((name) => name !== "") // leave out the empty ones
    .join(" ");

  // NEW (#6): everything the Add button needs
  const { isLoggedIn } = useAuth();
  const { addItem, emptyCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation(); // this menu's address, to come back to after logging in
  const [added, setAdded] = useState(false); // true for a moment after a good Add
  const [addError, setAddError] = useState(""); // e.g. "Please choose a size"

  // NEW (#6): what happens when + Add is pressed
  async function handleAdd() {
    // The picked size's id, or null for a dish with one size
    const sizeId = dish.sizes.length > 0 ? dish.sizes[sizeIndex].id : null;

    // Guest: remember the dish, then go to Log in. After logging in they come back
    // to this menu, and CartContext adds the dish for them.
    if (!isLoggedIn) {
      savePendingAdd(dish.id, sizeId);
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setAddError("");
    let status = await addItem(dish.id, sizeId);

    // 409: the cart has food from another restaurant. The backend's message is the question
    // "Your cart has food from Wrap Rapid. Start a new cart?"
    // window.confirm shows it with OK / Cancel and gives back true (OK) or false (Cancel).
    if (
      status.state === "failure" &&
      status.message.startsWith("Your cart has food from")
    ) {
      if (!window.confirm(status.message)) {
        return; // Cancel: leave the cart as it is
      }
      await emptyCart(); // OK: empty the cart, then add the new dish
      status = await addItem(dish.id, sizeId);
    }

    if (status.state === "success") {
      setAdded(true);
      setTimeout(() => setAdded(false), 1500); // show "✓ Added" for 1.5 seconds
    } else if (status.state === "failure") {
      setAddError(status.message); // e.g. "Sorry, this dish is sold out"
    }
  }

  // #3: size picker, only for dishes with sizes. The cart (#6) uses sizeIndex.
  // CHANGED (menu polish): joined buttons that show each size's price,
  // e.g. [Regular £5.49 | Large £6.99]. Kept in a variable because the big card and the
  // compact card show it in different places. null = nothing is shown.
  const sizePicker = hasSizes ? (
    <div className="size-picker">
      {dish.sizes.map((size, index) => (
        <button
          key={size.id}
          type="button"
          className={index === sizeIndex ? "size active" : "size"}
          onClick={() => setSizeIndex(index)}
        >
          {size.name} {toPounds(size.price)}
        </button>
      ))}
    </div>
  ) : null;

  return (
    // "sold-out" class greys the whole card out when the dish is unavailable
    <div className={cardClass}>
      {/* Picture: the real photo if there is one, otherwise an emoji that fits the dish
          on a coloured background. CHANGED (#46): the owner's picked emoji comes first. */}
      <div className={`dish-photo ${photoColour(dish.id)}`}>
        {dish.photo_url ? (
          <img src={dish.photo_url} alt={dish.name} />
        ) : (
          <span>{dishEmoji(dish.name, dish.section, dish.emoji)}</span>
        )}
      </div>

      <div className="dish-body">
        <div className="dish-top">
          <h3>{dish.name}</h3>
          {/* the big card has the price at the top; the compact one at the bottom */}
          {!compact && <span className="dish-price">{priceText}</span>}
        </div>

        {/* && = only show the description if there is one */}
        {dish.description && <p className="muted">{dish.description}</p>}

        {/* The coloured tags, like the screenshot */}
        <div className="dish-tags">
          {/* Prep time: 0 minutes means it's ready to grab (crisps, cans) */}
          <span className="tag tag-time">
            ⚡ {prepLabel(dish.prep_minutes)}
          </span>

          {/* Diet badge: always one of the three */}
          {dish.diet_type === "vegetarian" && (
            <span className="tag tag-veg">🥕 Vegetarian</span>
          )}
          {dish.diet_type === "vegan" && (
            <span className="tag tag-veg">🌱 Vegan</span>
          )}
          {dish.diet_type === "non_veg" && (
            <span className="tag tag-plain">Non-veg</span>
          )}

          {/* Halal badge: meat-free dishes (not_applicable) show none */}
          {dish.halal_status === "halal" && (
            <span className="tag tag-halal">☪ Halal</span>
          )}
          {dish.halal_status === "non_halal" && (
            <span className="tag tag-plain">Non-halal</span>
          )}
        </div>

        {/* #3: allergens, e.g. "Contains: gluten, milk".
            CHANGED (menu polish): the names in red, and "No listed allergens" when none.
            map takes each allergen's short name; join(", ") puts commas between them. */}
        <p className="allergens">
          {dish.allergens.length > 0 ? (
            <>
              Contains:{" "}
              <b>
                {dish.allergens.map((a) => allergenLabel(a.name)).join(", ")}
              </b>
            </>
          ) : (
            "No listed allergens"
          )}
        </p>

        {/* the compact card has its sizes above the bottom row */}
        {compact && sizePicker}

        <div className="dish-bottom">
          {/* NEW (menu polish): the compact card shows the price here, on the left;
              the big card shows its sizes here instead, left of the Add button */}
          {compact && <span className="dish-price">{priceText}</span>}
          {!compact && sizePicker}
          {/* Sold out: show a message and switch the button off */}
          {!dish.is_available && (
            <span className="sold-out-text">Not available</span>
          )}
          {/* NEW (#28): dish is available but the restaurant is closed */}
          {dish.is_available && !restaurantOpen && (
            <span className="sold-out-text">Closed right now</span>
          )}
          {/* NEW (#6): any problem from the backend, e.g. "Please choose a size" */}
          {addError && <span className="add-error">{addError}</span>}
          {/* NEW (#6): the button now adds to the cart */}
          {/* CHANGED (menu polish): the compact card has a round "+" button.
              aria-label = what a screen reader says for it */}
          <button
            className="btn-add"
            disabled={!canAdd}
            onClick={handleAdd}
            aria-label={`Add ${dish.name}`}
          >
            {added ? (compact ? "✓" : "✓ Added") : compact ? "+" : "+ Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DishCard;
