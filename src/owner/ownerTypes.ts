// ownerTypes.ts (NEW #10)
// The SHAPE of the owner's data, the same fields as the backend's app/restaurant/schemas.py,
// plus the fixed lists the owner's forms pick from.

// pending = waiting for the admin, approved = live, rejected = the admin said no (with a reason)
export type ReviewStatus = "pending" | "approved" | "rejected";

// One of MY restaurants (backend: OwnerRestaurantOut)
export type OwnerRestaurant = {
  id: number;
  name: string;
  cuisine: string;
  description: string | null;
  address_line: string;
  postcode: string;
  opening_hours: Record<string, string>; // e.g. { mon: "11:00-22:00" }; a missing day = closed
  delivery_radius_miles: number;
  status: ReviewStatus;
  rejection_reason: string | null;
  photo_url: string | null; // NEW (#46): a short-lived S3 link to the photo; null = no photo yet
};

// One dish of my restaurant (backend: OwnerDishOut)
export type OwnerDish = {
  id: number;
  restaurant_id: number;
  name: string;
  description: string | null;
  section: string;
  price: number;
  diet_type: string;
  halal_status: string;
  prep_minutes: number;
  is_available: boolean;
  allergens: string[];
  emoji: string | null; // NEW (#46): the dish's picture, picked from DISH_EMOJIS
  status: ReviewStatus;
  rejection_reason: string | null;
};

// The days in the order a week is shown, with the key the backend expects
export const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

// The same allowed values as the backend (app/models/menu_item.py and allergen.py)
export const SECTIONS = ["Starters", "Mains", "Desserts", "Drinks"];
export const DIET_TYPES = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "non_veg", label: "Non-veg" },
];
export const HALAL_STATUSES = [
  { value: "halal", label: "Halal" },
  { value: "non_halal", label: "Non-halal" },
  { value: "not_applicable", label: "No meat (not applicable)" },
];
export const UK_ALLERGENS = [
  "celery",
  "cereals containing gluten",
  "crustaceans",
  "eggs",
  "fish",
  "lupin",
  "milk",
  "molluscs",
  "mustard",
  "peanuts",
  "sesame",
  "soya",
  "sulphites",
  "tree nuts",
];
export const MAX_PREP_MINUTES = 10; // SnackTrack rule (backend DishIn): 1 to 10 minutes

// NEW (#46): the dish pictures an owner can pick from. The SAME list as the backend's
// DISH_EMOJIS (app/models/menu_item.py), which refuses anything else. Emojis instead of
// photos keep every menu in the SnackTrack look.
export const DISH_EMOJIS = [
  "🥟",
  "🍢",
  "🌯",
  "🥙",
  "🌮",
  "🍔",
  "🍕",
  "🌭",
  "🥪",
  "🍗",
  "🍖",
  "🍛",
  "🍜",
  "🍝",
  "🍚",
  "🍱",
  "🍣",
  "🍤",
  "🥗",
  "🥔",
  "🍟",
  "🧆",
  "🥘",
  "🫓",
  "🥐",
  "🥯",
  "🧇",
  "🥞",
  "🍰",
  "🧁",
  "🍩",
  "🍪",
  "🍫",
  "🍦",
  "🍨",
  "🥭",
  "🍉",
  "🍓",
  "🥤",
  "🧋",
  "🥛",
  "☕",
];

// NEW (#46): the restaurant photo rules, the same as the backend's PhotoUploadIn
export const PHOTO_TYPES = ["image/jpeg", "image/png"]; // JPG or PNG only
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

// The coloured pill for a status, using the shared .badge classes in index.css
export function statusBadge(status: ReviewStatus): {
  text: string;
  className: string;
} {
  if (status === "approved")
    return { text: "✓ Live", className: "badge badge-green" };
  if (status === "rejected")
    return { text: "Rejected", className: "badge badge-red" };
  return { text: "Waiting for approval", className: "badge badge-orange" };
}

// NEW (owner orders): one dish line on an order (backend: OwnerOrderItemOut)
export type OwnerOrderItem = {
  name: string;
  size_name: string | null;
  quantity: number;
  prep_minutes: number;
};

// NEW (owner orders): one order on the Orders tab (backend: OwnerOrderOut).
// No customer name, address or phone: only the postcode area (e.g. "IG1").
export type OwnerOrder = {
  id: number;
  order_number: string; // e.g. "ST-10030"
  restaurant_id: number;
  restaurant_name: string;
  status: "paid" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
  paid_at: string;
  ready_at: string | null; // when the food should be ready for the rider
  pickup_at: string | null; // when the rider collects it
  cancelled_at: string | null;
  items_subtotal: string; // money comes as text, e.g. "11.98" (exact Decimal on the backend)
  delivery_area: string;
  items: OwnerOrderItem[];
};

// NEW (owner orders): GET /api/owner/orders
export type OwnerOrders = {
  server_time: string; // the backend's clock, for "ready in 4:10"
  orders: OwnerOrder[];
};
