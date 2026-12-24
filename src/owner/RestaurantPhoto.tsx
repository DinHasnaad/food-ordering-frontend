// RestaurantPhoto.tsx (NEW #46)
// The restaurant photo on the Owner dashboard: the photo (or the cuisine emoji),
// a "Choose a photo" button, a preview, and "Upload" with a progress bar.
//
// The photo goes STRAIGHT from the browser to the private S3 bucket, never through
// our backend. 3 steps:
// 1. POST /api/owner/restaurants/{id}/photo-upload -> the backend checks the owner and
//    gives back a PRE-SIGNED form for S3: { url, fields, key } (works for 5 minutes)
// 2. POST the fields + the file to S3 (url). S3 itself refuses a file over 5 MB.
// 3. PUT /api/owner/restaurants/{id}/photo { key } -> the backend checks the file is in S3,
//    saves the key and sends the restaurant back to "pending" for the admin.

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { authFetch } from "../api";
import { cuisineEmoji } from "../cuisineEmoji";
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from "./ownerTypes";
import type { OwnerRestaurant } from "./ownerTypes";

// The answer to step 1 (backend: PhotoUploadOut)
type UploadForm = {
  url: string; // the S3 address to send the form to
  fields: Record<string, string>; // the signed fields S3 checks (key, policy, signature...)
  key: string; // where the photo will be, e.g. "restaurants/12/3f9a....jpg"
};

type Props = {
  restaurant: OwnerRestaurant;
  onSaved: () => void; // CALLBACK: the dashboard reloads (the restaurant is now pending)
};

// Sends the file to S3 with XMLHttpRequest instead of fetch, because only
// XMLHttpRequest reports upload PROGRESS (how many bytes have gone so far).
// onProgress gets a number from 0 to 100. Resolves true if S3 said OK (204).
function sendToS3(
  form: UploadForm,
  file: File,
  onProgress: (percent: number) => void,
): Promise<boolean> {
  // A Promise lets the caller "await" the upload like a fetch
  return new Promise((resolve) => {
    const body = new FormData();
    // S3 rule: the signed fields go first and the file goes LAST
    Object.entries(form.fields).forEach(([name, value]) =>
      body.append(name, value),
    );
    body.append("file", file);

    const request = new XMLHttpRequest();
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () =>
      resolve(request.status >= 200 && request.status < 300);
    request.onerror = () => resolve(false); // network error or CORS refused
    request.open("POST", form.url);
    request.send(body);
  });
}

function RestaurantPhoto({ restaurant, onSaved }: Props) {
  const [file, setFile] = useState<File | null>(null); // the photo picked, not sent yet
  const [previewUrl, setPreviewUrl] = useState(""); // a local link to show the picked file
  const [progress, setProgress] = useState<number | null>(null); // null = not uploading
  const [message, setMessage] = useState(""); // green line after a good upload
  const [error, setError] = useState("");

  // URL.createObjectURL makes a temporary link to the file on this computer, so the
  // preview shows before anything is uploaded. The cleanup function frees that memory
  // when the preview changes or the component goes away.
  useEffect(() => {
    if (previewUrl === "") return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // The owner picked a file: check it the same way as the backend, then preview it
  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    setMessage("");
    setError("");
    setFile(null);
    setPreviewUrl("");
    if (picked === null) return;
    if (!PHOTO_TYPES.includes(picked.type)) {
      setError("Only JPG or PNG photos");
      return;
    }
    if (picked.size > MAX_PHOTO_BYTES) {
      setError("The photo must be 5 MB or smaller");
      return;
    }
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
  }

  async function upload() {
    if (file === null) return;
    setError("");
    setProgress(0);
    const path = `/api/owner/restaurants/${restaurant.id}`;

    // Step 1: ask the backend for the signed S3 form
    const step1 = await authFetch(`${path}/photo-upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content_type: file.type, size_bytes: file.size }),
    });
    if (step1.status.state !== "success") {
      setProgress(null);
      setError(
        step1.status.state === "failure"
          ? step1.status.message
          : "Something went wrong",
      );
      return;
    }
    const form = step1.data as UploadForm;

    // Step 2: send the photo straight to S3, showing the progress bar
    const sent = await sendToS3(form, file, setProgress);
    if (!sent) {
      setProgress(null);
      setError("The photo could not be uploaded. Please try again.");
      return;
    }

    // Step 3: tell the backend the upload worked, so it saves the photo
    const step3 = await authFetch(`${path}/photo`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: form.key }),
    });
    setProgress(null);
    if (step3.status.state !== "success") {
      setError(
        step3.status.state === "failure"
          ? step3.status.message
          : "Something went wrong",
      );
      return;
    }
    setFile(null);
    setPreviewUrl("");
    setMessage("✓ Uploaded. Our team will check the new photo.");
    onSaved();
  }

  // What the frame shows: the new preview first, then the saved photo, else the emoji
  const shownUrl = previewUrl || restaurant.photo_url;

  return (
    <div className="owner-photo">
      <div className="owner-photo-frame">
        {shownUrl ? (
          <img src={shownUrl} alt={restaurant.name} />
        ) : (
          <span>{cuisineEmoji(restaurant.cuisine)}</span>
        )}
      </div>

      <div className="owner-photo-side">
        <strong>Restaurant photo</strong>
        <span className="muted small">
          JPG or PNG, up to 5 MB. Customers see it on your tile and menu.
        </span>

        {/* The real file box is hidden; the label looks like a button and opens it */}
        <label className="owner-btn small owner-file">
          {restaurant.photo_url ? "Change photo" : "Choose a photo"}
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={handlePick}
            disabled={progress !== null}
          />
        </label>

        {file !== null && progress === null && (
          <button
            type="button"
            className="owner-btn small primary"
            onClick={upload}
          >
            Upload {file.name}
          </button>
        )}

        {progress !== null && (
          <div className="owner-progress" aria-label="Upload progress">
            {/* the inner bar grows from 0% to 100% wide */}
            <div style={{ width: `${progress}%` }} />
            <span>{progress}%</span>
          </div>
        )}

        {message && <p className="form-message success">{message}</p>}
        {error && <p className="form-message error">{error}</p>}
      </div>
    </div>
  );
}

export default RestaurantPhoto;
