// DishCard.tsx
// One dish on the Menu page: picture, name, price, tags and the Add button.
// It is a separate component so the Menu page stays short, and so we can
// reuse the same card later (e.g. dishes on the Home page).

import { useState } from "react"; // NEW (#3): remembers which size is picked
import { useLocation, useNavigate } from "react-router-dom"; // NEW (#6)
import type { MenuItem } from "../types";
import { useAuth } from "../context/AuthContext"; // NEW (#6)
import { savePendingAdd, useCart } from "../context/CartContext"; // NEW (#6)

// A placeholder emoji for each section, used when a dish has no photo yet
// (photos come later, when owners upload them to S3).
const PLACEHOLDER: Record<string, string> = {
  Starters: "🍟",
  Mains: "🌯",
  Desserts: "🍪",
  Drinks: "🥤",
};

// Turns a number into pounds, e.g. 5.5 -> "£5.50"
function toPounds(price: number): string {
  return `£${price.toFixed(2)}`;
}

// Props = the inputs this component receives from its parent (MenuPage)
type DishCardProps = {
  dish: MenuItem;
  restaurantOpen: boolean; // NEW (#28): false = restaurant closed, so nothing can be added
};

function DishCard({ dish, restaurantOpen }: DishCardProps) {
  // NEW (#28): the dish can be added only if it is available AND the restaurant is open
  const canAdd = dish.is_available && restaurantOpen;

  // NEW (#3): which size is picked, by its position in dish.sizes (0 = the first, smallest)
  const [sizeIndex, setSizeIndex] = useState(0);
  // The price to show: the picked size's price, or the normal price if there are no sizes
  const shownPrice =
    dish.sizes.length > 0 ? dish.sizes[sizeIndex].price : dish.price;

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

  return (
    // "sold-out" class greys the whole card out when the dish is unavailable
    <div className={dish.is_available ? "dish-card" : "dish-card sold-out"}>
      {/* Picture: the real photo if there is one, otherwise the emoji placeholder */}
      <div className="dish-photo">
        {dish.photo_url ? (
          <img src={dish.photo_url} alt={dish.name} />
        ) : (
          <span>{PLACEHOLDER[dish.section] ?? "⚡"}</span>
        )}
      </div>

      <div className="dish-body">
        <div className="dish-top">
          <h3>{dish.name}</h3>
          <span className="dish-price">{toPounds(shownPrice)}</span>
        </div>

        {/* && = only show the description if there is one */}
        {dish.description && <p className="muted">{dish.description}</p>}

        {/* NEW (#3): size picker, only for dishes with sizes.
            Pressing a size changes the price above. (The cart, #6, will use sizeIndex.) */}
        {dish.sizes.length > 0 && (
          <div className="size-picker">
            {dish.sizes.map((size, index) => (
              <button
                key={size.id}
                type="button"
                className={index === sizeIndex ? "size active" : "size"}
                onClick={() => setSizeIndex(index)}
              >
                {size.name}
              </button>
            ))}
          </div>
        )}

        {/* The coloured tags, like the screenshot */}
        <div className="dish-tags">
          {/* Prep time: 0 minutes means it's ready to grab (crisps, cans) */}
          <span className="tag tag-time">
            ⚡{" "}
            {dish.prep_minutes === 0 ? "Ready now" : `${dish.prep_minutes} min`}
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

        {/* NEW (#3): allergens, only if the dish has any, e.g. "Contains: milk, eggs".
            map takes each allergen's name; join(", ") puts commas between them. */}
        {dish.allergens.length > 0 && (
          <p className="allergens">
            Contains: {dish.allergens.map((a) => a.name).join(", ")}
          </p>
        )}

        <div className="dish-bottom">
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
          <button className="btn-add" disabled={!canAdd} onClick={handleAdd}>
            {added ? "✓ Added" : "+ Add"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DishCard;
