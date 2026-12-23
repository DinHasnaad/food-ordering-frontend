// htmx.ts
// Sets up HTMX once for the whole app.
// HTMX lets a <form> send itself to the backend using attributes
// like hx-post, so we don't write fetch() code in every page.

import htmx from "htmx.org";
import { csrfTokenNow, getCsrfToken } from "./api"; // NEW (#12)

// By default HTMX only talks to the SAME address as the page (localhost:5173).
// Our backend is on a different address (127.0.0.1:8000), so allow that.
htmx.config.selfRequestsOnly = false;

// HTMX normally sends forms as "form data". Our sign up endpoint expects JSON.
// This small extension, called "json-enc", turns the form's fields into JSON.
// A form uses it by adding  hx-ext="json-enc"
htmx.defineExtension("json-enc", {
  // Runs before sending: tell the backend the body is JSON
  onEvent(name: string, event: CustomEvent) {
    if (name === "htmx:configRequest") {
      event.detail.headers["Content-Type"] = "application/json";
    }
    return true;
  },
  // Turns the form fields (name -> value) into a JSON text
  encodeParameters(_xhr: XMLHttpRequest, parameters: FormData) {
    return JSON.stringify(Object.fromEntries(parameters));
  },
});

// NEW (#12): EVERY form HTMX sends (e.g. sign up) gets the CSRF token in the
// "X-CSRF-Token" header. "htmx:configRequest" fires just before each request is sent.
htmx.on("htmx:configRequest", (event) => {
  (event as CustomEvent).detail.headers["X-CSRF-Token"] = csrfTokenNow();
});

// NEW (#12): fetch the first token as soon as the app starts,
// so it is ready before anyone presses "Create account".
void getCsrfToken();

export default htmx;
