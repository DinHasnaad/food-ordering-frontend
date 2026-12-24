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
