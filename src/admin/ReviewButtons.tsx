// ReviewButtons.tsx (NEW #11)
// The Approve / Reject buttons under ONE pending restaurant or dish.
// Reject first opens a small box for the reason (the owner will read it), then sends it.
// kind = "restaurants" or "dishes", so the SAME component calls
//   POST /api/admin/restaurants/{id}/approve | reject   or
//   POST /api/admin/dishes/{id}/approve | reject

import { useState } from "react";
import { authFetch } from "../api";
import type { ApiStatus } from "../api";

type Props = {
  kind: "restaurants" | "dishes";
  id: number;
  name: string;
  onDone: (message: string) => void; // CALLBACK: the page shows the message and reloads the list
};

function ReviewButtons({ kind, id, name, onDone }: Props) {
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });
  const [rejecting, setRejecting] = useState(false); // is the reason box open?
  const [reason, setReason] = useState("");

  // Shared by both buttons: action = "approve" or "reject"; only reject sends a body
  async function send(action: "approve" | "reject") {
    if (action === "reject" && reason.trim().length < 3) {
      setStatus({
        state: "failure",
        message: "Please give a short reason the owner can act on",
      });
      return;
    }
    setStatus({ state: "loading" });
    const result = await authFetch(`/api/admin/${kind}/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body:
        action === "reject"
          ? JSON.stringify({ reason: reason.trim() })
          : undefined,
    });
    setStatus(result.status); // e.g. 409 "This dish is already approved"
    if (result.status.state === "success") {
      onDone(
        action === "approve" ? `✓ ${name} is live` : `${name} was rejected`,
      );
    }
  }

  const busy = status.state === "loading";

  return (
    <div>
      {rejecting ? (
        // The reason box: the owner sees this text on their dashboard
        <div className="admin-reject">
          <input
            className="input"
            placeholder="Reason, e.g. Please list the allergens in the sauce"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={255}
          />
          <button
            type="button"
            className="owner-btn"
            onClick={() => setRejecting(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="owner-btn primary"
            disabled={busy}
            onClick={() => send("reject")}
          >
            Send rejection
          </button>
        </div>
      ) : (
        <div className="owner-buttons">
          <button
            type="button"
            className="owner-btn approve"
            disabled={busy}
            onClick={() => send("approve")}
          >
            ✓ Approve
          </button>
          <button
            type="button"
            className="owner-btn danger"
            onClick={() => setRejecting(true)}
          >
            Reject
          </button>
        </div>
      )}
      {status.state === "failure" && (
        <p className="form-message error">{status.message}</p>
      )}
    </div>
  );
}

export default ReviewButtons;
