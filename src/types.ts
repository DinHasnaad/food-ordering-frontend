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
