// riderPosition.ts (#128 live rider map)
// Works out WHERE the simulated rider is on the route, from the clock.
// The rider is not a real GPS device: the backend saved pickup_at (rider leaves the
// restaurant) and estimated_delivery_at (rider at the door) when the order was paid.
// So the rider is at the restaurant until pickup, at the door at delivery time, and in
// between moves along the route by the share of the ride time that has passed:
//   e.g. pickup 12:42, delivery 12:47, now 12:44:30 -> 50% of the time -> halfway along.

type LatLng = [number, number]; // [latitude, longitude]

// How far through the ride we are: 0 = at the restaurant, 1 = at the door
export function rideFraction(
  pickupAt: string,
  deliveryAt: string,
  now: number,
): number {
  const start = new Date(pickupAt).getTime();
  const end = new Date(deliveryAt).getTime();
  if (end <= start) return now >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

// Straight-line distance between two points in metres ("haversine" formula,
// the same maths as distance.py on the backend). Good enough for short hops between
// two route points that are only a few metres apart.
function metresBetween(a: LatLng, b: LatLng): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRadians(b[0] - a[0]);
  const dLng = toRadians(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a[0])) *
      Math.cos(toRadians(b[0])) *
      Math.sin(dLng / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

// Splits the route at the rider: "travelled" (restaurant -> rider, drawn solid) and
// "remaining" (rider -> door, drawn dotted). rider = the point between them.
// The fraction is of the DISTANCE, so the rider moves at a steady speed along the streets.
export function splitRoute(
  route: LatLng[],
  fraction: number,
): { rider: LatLng; travelled: LatLng[]; remaining: LatLng[] } {
  if (route.length < 2) {
    const only = route[0];
    return { rider: only, travelled: [only], remaining: [only] };
  }
  // The length of each piece of the route, and the whole route
  const pieces = route
    .slice(1)
    .map((point, i) => metresBetween(route[i], point));
  const total = pieces.reduce((sum, metres) => sum + metres, 0);
  let left = total * fraction; // metres still to go before we reach the rider
  for (let i = 0; i < pieces.length; i++) {
    if (left <= pieces[i] || i === pieces.length - 1) {
      // The rider is on piece i: part of the way from route[i] to route[i + 1]
      const share = pieces[i] === 0 ? 0 : Math.min(1, left / pieces[i]);
      const [lat1, lng1] = route[i];
      const [lat2, lng2] = route[i + 1];
      const rider: LatLng = [
        lat1 + (lat2 - lat1) * share,
        lng1 + (lng2 - lng1) * share,
      ];
      return {
        rider,
        travelled: [...route.slice(0, i + 1), rider],
        remaining: [rider, ...route.slice(i + 1)],
      };
    }
    left -= pieces[i];
  }
  return { rider: route[0], travelled: [route[0]], remaining: route }; // never reached
}
