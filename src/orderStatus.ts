// orderStatus.ts (#33, #54)
// Small shared helpers for showing an order's status and times.
// Used by the My orders page and the order page.
// NEW (#34): "Cancelled" badge (the "Refunded" badge is shown next to it).

import type { OrderDetail, OrderSummary } from "./types";

// The words and colour (a CSS class) for each status badge
export function statusBadge(order: OrderSummary | OrderDetail): {
  text: string;
  className: string;
} {
  // A payment that failed: the order never moves on (#32)
  if (order.status === "pending" && order.payment_status === "failed") {
    return { text: "Payment failed", className: "badge-red" };
  }
  switch (order.status) {
    case "pending":
      return { text: "Waiting for payment", className: "badge-grey" };
    case "paid":
      return { text: "Paid", className: "badge-green" };
    case "preparing":
      return { text: "Preparing", className: "badge-orange" };
    case "out_for_delivery":
      return { text: "Out for delivery", className: "badge-blue" };
    case "delivered":
      return { text: "Delivered", className: "badge-green" };
    case "cancelled": // NEW (#34)
      return { text: "Cancelled", className: "badge-red" };
    default:
      return { text: order.status, className: "badge-grey" };
  }
}

// "2026-12-16T12:47:00Z" -> "12:47" in the customer's own time zone
export function toClock(isoTime: string): string {
  return new Date(isoTime).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "2026-12-16T12:47:00Z" -> "16 Dec"
export function toDay(isoTime: string): string {
  return new Date(isoTime).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}
