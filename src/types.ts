// types.ts
// TypeScript TYPES for the data the backend sends us.
// They match the backend's Pydantic schemas in app/schemas/restaurant.py,
// so TypeScript warns us if we use a field name that doesn't exist.

// NEW (#3): one size of a dish (backend: SizeOut), e.g. { id: 3, name: "Large", price: 4.99 }
export type SizeOption = {
  id: number; // the cart will send this later (#6)
  name: string;
  price: number;
};

// NEW (#3): one allergen of a dish (backend: AllergenOut), e.g. { name: "milk" }
export type Allergen = {
  name: string;
};

// One dish (backend: MenuItemOut)
export type MenuItem = {
  id: number;
  name: string;
  description: string | null; // null = no description
  section: string; // "Starters" | "Mains" | "Desserts" | "Drinks"
  price: number; // e.g. 5.49
  photo_url: string | null; // null = no photo yet, we show a placeholder
  diet_type: "vegetarian" | "vegan" | "non_veg"; // union type: only these 3 values
  halal_status: "halal" | "non_halal" | "not_applicable";
  prep_minutes: number; // 0 = ready now (crisps, cans)
  is_available: boolean; // false = sold out
  sizes: SizeOption[]; // NEW (#3): [] = one size only, so "price" is the price
  allergens: Allergen[]; // NEW (#3): e.g. [{ name: "milk" }]; [] = none
};

// One heading with its dishes (backend: MenuSection)
export type MenuSection = {
  section: string;
  items: MenuItem[];
};

// The whole menu reply (backend: RestaurantMenu)
export type RestaurantMenu = {
  id: number;
  name: string;
  cuisine: string;
  address_line: string; // NEW (#3): e.g. "12 Camden High Street"
  postcode: string; // NEW (#3)
  opening_hours: Record<string, string>; // e.g. { mon: "11:00-23:00", ... }
  delivery_fee: number;
  is_open: boolean; // worked out by the backend in UK time
  open_label: string; // e.g. "Open until 23:00" or "Closed, opens at 11:00"
  sections: MenuSection[];
};

// One restaurant in the Home page list (backend: RestaurantCard, GET /api/restaurants)
export type RestaurantCard = {
  id: number;
  name: string;
  cuisine: string;
  description: string | null;
  photo_url: string | null;
  delivery_fee: number;
  is_open: boolean;
  open_label: string;
  distance_miles: number | null; // NEW (#17): miles from the customer, null if we don't know where they are
};

// NEW (#6): one line in the cart (backend: CartLineOut)
export type CartLine = {
  id: number; // the cart line's id (used to change or remove it)
  menu_item_id: number;
  name: string;
  size_id: number | null;
  size_name: string | null; // e.g. "Large"; null if the dish has one size
  photo_url: string | null;
  unit_price: number; // price of ONE
  quantity: number;
  line_total: number; // unit_price x quantity
};

// NEW (#6): the whole cart (backend: CartOut, GET /api/cart)
export type Cart = {
  restaurant_id: number | null; // null = empty cart
  restaurant_name: string | null;
  lines: CartLine[];
  item_count: number; // for the red bubble on the Cart button
  total: number;
};

// NEW (#7): the price breakup (backend: PriceBreakup)
export type PriceBreakup = {
  items_subtotal: number;
  service_fee_percent: number; // e.g. 5
  service_fee: number;
  delivery_fee: number;
  surcharge: number; // 0 when switched off
  surcharge_label: string | null; // e.g. "Rain surcharge"; null when switched off
  total: number;
};

// NEW (#7): GET /api/checkout (backend: CheckoutQuote)
export type CheckoutQuote = {
  cart: Cart;
  breakup: PriceBreakup;
  // From the customer's profile; null if not filled in yet
  address_line: string | null;
  city: string | null;
  postcode: string | null;
  phone: string | null;
};

// NEW (#7): a placed order (backend: OrderOut), only the parts we use for now
export type PlacedOrder = {
  id: number;
  order_number: string; // e.g. "ST-10482"
  status: string; // "pending" until paid, then "paid"
  restaurant_name: string;
  breakup: PriceBreakup;
  // NEW (#41 part 2): lets Stripe's card box pay THIS order.
  // Only POST /api/orders sends it (confirm-payment does not), so it is optional here.
  client_secret?: string;
};
