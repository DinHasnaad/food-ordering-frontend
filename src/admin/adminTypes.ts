// adminTypes.ts (NEW #11)
// The SHAPE of GET /api/admin/pending (backend app/admin/schemas.py PendingOut):
// the same fields the owner sees, plus who owns the restaurant / which restaurant a dish is in.

import type { OwnerDish, OwnerRestaurant } from "../owner/ownerTypes";

// "&" = all the fields of OwnerRestaurant AND this extra one
export type PendingRestaurant = OwnerRestaurant & { owner_id: number | null };
export type PendingDish = OwnerDish & { restaurant_name: string };

export type Pending = {
  restaurants: PendingRestaurant[];
  dishes: PendingDish[];
};

// NEW (#11, backend #48): the platform fees (backend SettingsOut / SettingsIn)
export type FeeSettings = {
  service_fee_percent: number; // the markup, e.g. 5 = 5% of the items
  delivery_fee: number; // one delivery fee for every restaurant, e.g. 1.49
  surcharge_on: boolean; // true = add the surcharge to every order
  surcharge_amount: number; // e.g. 0.5
  surcharge_label: string; // e.g. "Rain surcharge"
};

// The same limits as the backend (app/admin/schemas.py)
export const MAX_MARKUP_PERCENT = 50;
export const MAX_FEE_POUNDS = 50;

// NEW (backend #105 step 44): the shape of GET /api/admin/system-health
// (backend app/admin/schemas.py SystemHealthOut). level = a traffic light colour.
export type HealthLevel = "green" | "amber" | "red";

export type ServiceStatus = {
  key: string; // e.g. "kafka"
  name: string; // e.g. "Order events (Kafka)"
  up: boolean;
  level: HealthLevel;
  job: string; // what it does, in one line
  impact: string | null; // only when down: what customers notice
  action: string | null; // only when down: what to do
};

export type HealthNumbers = {
  since: string; // when the API started (ISO time); every number counts from here
  requests: number;
  server_errors: number;
  error_rate_percent: number;
  slowest_path: string | null;
  slowest_average_seconds: number | null;
  orders_paid: number;
  payments_failed: number;
  assistant_questions: number;
  dead_letters: number | null; // null = no consumer is running, so unknown
};

export type HealthWarning = {
  level: HealthLevel;
  title: string;
  detail: string;
  action: string;
};

export type SystemHealth = {
  overall: HealthLevel;
  headline: string;
  checked_at: string;
  services: ServiceStatus[];
  numbers: HealthNumbers;
  warnings: HealthWarning[];
};
