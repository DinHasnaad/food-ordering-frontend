// useHtmxForm.ts
// A CUSTOM HOOK (a function starting with "use" that other components call).
// It connects one HTMX <form> to React, and is shared by Sign up and Log in.
// It gives back:
//   formRef = put this on the <form> so the hook can find it
//   status  = the ApiStatus union (idle / loading / success / failure)

import { useEffect, useRef, useState } from "react";
import htmx from "./htmx";
import { toApiStatus } from "./api";
import type { ApiStatus } from "./api";

type Options = {
  // Optional check in the browser before sending. Return false to stop the request.
  validate?: (form: HTMLFormElement) => boolean;
  // CALLBACK: runs when the backend says OK. Gets the backend's JSON reply.
  onSuccess: (data: unknown) => void;
};

export function useHtmxForm({ validate, onSuccess }: Options) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<ApiStatus>({ state: "idle" });

  // useEffect runs AFTER React has put the form on the page
  useEffect(() => {
    const form = formRef.current;
    if (form === null) return;

    // React adds the form after HTMX has loaded, so ask HTMX to read its hx- attributes now
    htmx.process(form);

    // HTMX fires this event just BEFORE it sends the request
    function handleBeforeRequest(event: Event) {
      if (validate && !validate(form!)) {
        event.preventDefault(); // a box is wrong: cancel, nothing is sent
        return;
      }
      setStatus({ state: "loading" });
    }

    // HTMX fires this event AFTER the backend answers (or the request fails)
    function handleAfterRequest(event: Event) {
      const xhr: XMLHttpRequest = (event as CustomEvent).detail.xhr;
      const result = toApiStatus(xhr.status, xhr.responseText); // shared function from api.ts
      setStatus(result);
      if (result.state === "success") {
        onSuccess(JSON.parse(xhr.responseText));
      }
    }

    form.addEventListener("htmx:beforeRequest", handleBeforeRequest);
    form.addEventListener("htmx:afterRequest", handleAfterRequest);

    // Clean up when the page closes, so the listeners don't stay behind
    return () => {
      form.removeEventListener("htmx:beforeRequest", handleBeforeRequest);
      form.removeEventListener("htmx:afterRequest", handleAfterRequest);
    };
  }, [validate, onSuccess]);

  return { formRef, status };
}
