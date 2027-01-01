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
  emoji: string | null; // NEW (#46): the emoji the owner picked; null = guess from the name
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
  rating_average: number | null; // NEW (#38): e.g. 4.3; null = no ratings yet ("New")
  rating_count: number; // NEW (#38)
  // NEW (menu header, screenshot 02)
  description: string | null; // e.g. "Grilled wraps, ready in minutes"
  photo_url: string | null; // null = show the cuisine emoji
  distance_miles: number | null; // null = we don't know where the customer is
  latest_review: LatestReview | null; // null = no written reviews yet
};

// NEW (menu header): the newest written review (backend: LatestReview)
export type LatestReview = {
  stars: number; // 1 to 5
  comment: string;
};

// NEW (#36): one search result = a restaurant card + the dishes that matched
// (backend: SearchResult, GET /api/restaurants/search?q=...). [] = the restaurant itself matched.
export type SearchResult = RestaurantCard & {
  matching_dishes: string[];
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
  estimated_minutes: number | null; // NEW (#72): about how long until the food is at the door; null = location unknown
  is_quick: boolean | null; // NEW (#72): true = arrives within 20 minutes (the SnackTrack promise)
  rating_average: number | null; // NEW (#38): e.g. 4.3; null = no ratings yet ("New")
  rating_count: number; // NEW (#38)
  labels: string[]; // NEW (tile labels): e.g. ["halal", "veg", "fish"]; [] = no icons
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

// NEW (#7): GET /api/checkout/estimate?postcode=... (backend: DeliveryEstimate)
export type DeliveryEstimate = {
  minutes: number; // longest prep + pickup + ride + 2 min buffer, e.g. 24
  miles: number | null; // distance to the postcode; null if it couldn't be looked up
  delivers: boolean; // false = outside the restaurant's delivery area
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

// NEW (#33, #54): one line of an order (backend: OrderItemOut)
export type OrderItem = {
  name: string;
  size_name: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  prep_minutes: number; // how long the kitchen needs for this dish
};

// NEW (#33, #54): one order with everything (backend: OrderOut, GET /api/orders/{id})
// Times come as text in ISO format, e.g. "2026-12-16T12:30:00Z"
export type OrderDetail = {
  id: number;
  order_number: string;
  status: string; // "pending", "paid", "preparing", "out_for_delivery", "delivered", "cancelled"
  payment_status: string | null; // "pending", "succeeded", "failed" or "refunded"
  restaurant_id: number; // NEW (#38): for the restaurant's ratings box
  restaurant_name: string;
  items: OrderItem[];
  breakup: PriceBreakup;
  delivery_address_line: string;
  delivery_city: string | null;
  delivery_postcode: string;
  phone: string;
  created_at: string;
  paid_at: string | null; // empty until paid
  estimated_delivery_at: string | null; // when the rider really arrives
  promised_at: string | null; // NEW (#54): the time we promise (+ 2 min buffer)
  ready_at: string | null; // when the kitchen should be done
  pickup_at: string | null; // when the rider should collect it
  server_time: string; // the backend's clock, to correct a wrong laptop clock
  working: DeliveryWorking | null; // NEW (#54): "How we worked it out"; null until paid
  // NEW (#34): cancel and refund
  can_cancel: boolean; // true = show the Cancel order button
  cancel_until: string | null; // when the 2-minute cancel window ends
  cancelled_at: string | null; // null = not cancelled
};

// NEW (#54): the "How we worked it out" box under the countdown (backend: DeliveryWorking)
export type DeliveryWorking = {
  longest_prep_dish: string; // e.g. "Chicken Shawarma Wrap"
  longest_prep_minutes: number;
  pickup_minutes: number;
  ride_miles: number | null; // null = the postcode couldn't be looked up
  ride_minutes: number;
  total_minutes: number; // prep + pickup + ride
  buffer_minutes: number; // NEW: 2
  promise_minutes: number; // NEW: total + buffer = the time we promise
};

// NEW (#35): one notification for an order, from MongoDB (backend: OrderNotificationOut)
export type OrderNotification = {
  message: string;
  created_at: string;
};

// NEW (#33): one line on the My orders page (backend: OrderSummary, GET /api/orders)
export type OrderSummary = {
  id: number;
  order_number: string;
  restaurant_name: string;
  created_at: string;
  total: number;
  status: string;
  payment_status: string | null;
  estimated_delivery_at: string | null;
  promised_at: string | null; // NEW (#54): the time we promise (+ 2 min buffer)
  my_stars: number | null; // NEW (#38): my rating, null = not rated yet
};

// NEW (#35): one notification in the bell (backend: BellNotificationOut)
export type BellNotification = {
  order_id: number; // the bell links to /orders/{order_id}
  order_number: string; // e.g. "ST-10012"
  message: string;
  read: boolean;
  created_at: string;
};

// NEW (#35): GET /api/notifications (backend: BellOut)
export type Bell = {
  unread_count: number;
  notifications: BellNotification[];
};

// NEW (#38): my rating for one order (backend: RatingOut)
export type Rating = {
  order_id: number;
  stars: number; // 1 to 5
  tags: string[]; // e.g. ["fast", "hot_and_fresh"]
  comment: string | null;
  created_at: string;
};

// NEW (#38): GET /api/restaurants/{id}/ratings (backend: RestaurantRatings)
export type RestaurantRatings = {
  restaurant_id: number;
  average: number | null; // null = no ratings yet ("New")
  count: number;
  by_stars: Record<string, number>; // { "5": 20, "4": 6, ... } (JSON keys are text)
};

// NEW (RAG step R4): the assistant's reply (backend: ChatOut, POST /api/assistant/chat)
export type AssistantReply = {
  answer: string; // e.g. "Yes, you can cancel within 2 minutes of paying..."
  sources: string[]; // where the facts came from, e.g. "cancel-and-refunds.md > Cancelling"
  tools_used: string[]; // which tools the agent chose, e.g. ["find_dishes", "search_policies"]
};

// NEW (#42): one dish in the Home page "Ready fast near you" row
// (backend: ReadyFastDish, GET /api/restaurants/ready-fast)
export type ReadyFastDish = {
  id: number;
  name: string;
  section: string; // picks the placeholder emoji
  emoji: string | null; // NEW (#46): the emoji the owner picked (comes first)
  price: number;
  prep_minutes: number; // 0 = ready now
  diet_type: "vegetarian" | "vegan" | "non_veg";
  halal_status: "halal" | "non_halal" | "not_applicable";
  restaurant_id: number;
  restaurant_name: string;
};

// NEW (#128): one point on the rider map (GET /api/orders/{id}/map)
export type MapPoint = {
  lat: number;
  lng: number;
  label: string; // e.g. "Wrap Rapid" or "Your door"
};

// NEW (#128): everything the order page needs to draw the rider map
export type OrderMap = {
  order_id: number;
  status: string;
  restaurant: MapPoint;
  customer: MapPoint | null; // null = no map (postcode not found)
  route: [number, number][]; // [[lat, lng], ...] along the streets; [] = not planned yet
  route_source: "road" | "straight" | null;
  route_miles: number | null;
  pickup_at: string | null;
  estimated_delivery_at: string | null;
  server_time: string;
};
