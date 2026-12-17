// liveOrders.ts (#32, #35)
// ONE shared live connection (Server-Sent Events) to GET /api/live/orders for the whole tab.
// The backend sends an order id (e.g. "12") the moment that order changes in Kafka.
//
// Why shared: the Navbar bell AND the order pages all want these messages. If each opened
// its own EventSource, one tab would hold 2 connections, and a browser only allows about
// 6 connections to the same server at once (HTTP/1.1), so a few tabs would block normal calls.
// Here the first listener opens the connection, and the last one to leave closes it.

import { API_URL } from "./api";

type Listener = (orderId: string) => void;

const listeners = new Set<Listener>(); // everyone who wants to hear about order changes
let stream: EventSource | null = null; // the one connection (null = not open)

// Start listening. Returns a function that stops listening (used in a useEffect cleanup).
export function listenToOrders(listener: Listener): () => void {
  listeners.add(listener);
  if (stream === null) {
    stream = new EventSource(`${API_URL}/api/live/orders`);
    // Pass each order id to every listener
    stream.onmessage = (message) => {
      listeners.forEach((each) => each(message.data));
    };
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && stream !== null) {
      stream.close(); // nobody is listening any more
      stream = null;
    }
  };
}
