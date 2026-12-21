// AskSnackTrack.tsx (RAG step R4)
// The "Ask SnackTrack" chat panel: a round button in the bottom-right corner of every page.
// Clicking it opens a small chat window where a customer types a question, e.g.
// "Any nut-free wraps near me?" or "Where is my order?", and the AI agent answers.
//
// 1. Sends POST /api/assistant/chat with the question + the saved delivery location
//    (location.ts cookie), so "near me" questions use the customer's address.
// 2. Logged in -> sent with authFetch (adds the token, so the agent can look up "my order";
//    an expired token is refreshed quietly). Guest -> sent with postJson (no token).
// 3. Each answer shows its sources ("From: ...") under it.
// 4. Each question is answered on its own: the backend does not see earlier questions.
// 5. The chat stays while the customer moves between pages (the component sits in App.tsx,
//    outside <Routes>), and is cleared by a page refresh.

import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { authFetch, postJson } from "../api";
import { useAuth } from "../context/AuthContext";
import { loadLocation } from "../location";
import type { AssistantReply } from "../types";

import "./AskSnackTrack.css";

// Same limits as the backend (Rule 1 in agent.py): 3 to 500 characters
const MIN_QUESTION = 3;
const MAX_QUESTION = 500;

// Example questions shown before the first question; clicking one asks it
const EXAMPLES = [
  "Any nut-free wraps near me?",
  "Can I cancel my order?",
  "Where is my order?",
];

// One bubble in the chat
type ChatMessage =
  | { from: "customer"; text: string }
  | { from: "assistant"; text: string; sources: string[] }
  | { from: "error"; text: string }; // red bubble, e.g. "Cannot reach server."

function AskSnackTrack() {
  const { isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false); // is the chat window showing?
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState(""); // what is typed in the box now
  const [waiting, setWaiting] = useState(false); // waiting for the answer?
  const listRef = useRef<HTMLDivElement>(null); // the scrolling list of bubbles

  // After every new bubble (or the "Thinking..." line), scroll to the bottom
  useEffect(() => {
    const list = listRef.current;
    if (list !== null) list.scrollTop = list.scrollHeight;
  }, [messages, waiting]);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < MIN_QUESTION || waiting) return; // too short, or already asking

    // Show the customer's question straight away and empty the box
    setMessages((old) => [...old, { from: "customer", text: trimmed }]);
    setQuestion("");
    setWaiting(true);

    // The delivery location saved by the location bar (or null if there is none)
    const location = loadLocation();
    const body = {
      question: trimmed,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
    };

    // Logged in: authFetch adds the token. Guest: postJson sends no token.
    const result = isLoggedIn
      ? await authFetch("/api/assistant/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
      : await postJson("/api/assistant/chat", body);

    if (result.status.state === "success") {
      const reply = result.data as AssistantReply;
      setMessages((old) => [
        ...old,
        { from: "assistant", text: reply.answer, sources: reply.sources },
      ]);
    } else if (result.status.state === "failure") {
      // e.g. 503 "The assistant is not available right now" or "Cannot reach server."
      const message = result.status.message;
      setMessages((old) => [...old, { from: "error", text: message }]);
    }
    setWaiting(false);
  }

  // The form's Send button (or Enter key). SubmitEvent replaces the old (deprecated) FormEvent.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser reloading the page
    ask(question);
  }

  // Closed: only the round button shows
  if (!open) {
    return (
      <button
        type="button"
        className="ask-open-button"
        onClick={() => setOpen(true)}
      >
        💬 Ask SnackTrack
      </button>
    );
  }

  return (
    <section className="ask-panel" aria-label="Ask SnackTrack">
      <header className="ask-header">
        <div>
          <strong>Ask SnackTrack</strong>
          <span className="ask-subtitle">
            Dishes, allergens, delivery and your order
          </span>
        </div>
        <button
          type="button"
          className="ask-close"
          onClick={() => setOpen(false)}
          aria-label="Close chat"
        >
          ✕
        </button>
      </header>

      <div className="ask-list" ref={listRef}>
        {/* Before the first question: a short hello and example questions */}
        {messages.length === 0 && (
          <div className="ask-welcome">
            <p>Hi! Ask me about dishes, allergens, delivery or your order.</p>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="ask-example"
                onClick={() => ask(example)}
              >
                {example}
              </button>
            ))}
          </div>
        )}

        {/* One bubble per message. index is a safe key: bubbles are only ever added at the end */}
        {messages.map((message, index) => (
          <div key={index} className={`ask-bubble ask-${message.from}`}>
            {message.text}
            {message.from === "assistant" && message.sources.length > 0 && (
              <div className="ask-sources">
                From: {message.sources.join(" · ")}
              </div>
            )}
          </div>
        ))}

        {waiting && <div className="ask-thinking">Thinking…</div>}
      </div>

      <form className="ask-form" onSubmit={handleSubmit}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Type your question"
          maxLength={MAX_QUESTION}
          aria-label="Your question"
        />
        <button
          type="submit"
          disabled={waiting || question.trim().length < MIN_QUESTION}
        >
          Send
        </button>
      </form>
    </section>
  );
}

export default AskSnackTrack;
