import { useCallback, useEffect, useRef, useState } from "react";
import ScreenShell from "../components/ScreenShell.jsx";
import { askChat, sendVoice } from "../api.js";
import { useRecorder } from "../hooks.js";
import { linkify } from "../linkify.jsx";

export const SUGGESTIONS = [
  "What has Patrick shipped?",
  "Has he built anything with an LLM API?",
  "Does he have any iOS experience?",
];

const WAKING_AFTER_MS = 5000;

function Bubble({ role, text }) {
  return (
    <div className={`bubble bubble-${role}`} data-role={role}>
      <span className="sr-only">{role === "user" ? "You: " : role === "error" ? "Error: " : "Chatbot: "}</span>
      {role === "bot" ? linkify(text) : text}
    </div>
  );
}

function useStatus(busy) {
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    if (!busy) {
      setWaking(false);
      return undefined;
    }
    const id = setTimeout(() => setWaking(true), WAKING_AFTER_MS);
    return () => clearTimeout(id);
  }, [busy]);
  if (!busy) return null;
  return waking ? "waking up the chatbot, this can take up to a minute…" : "thinking…";
}

function playAudio(b64) {
  if (!b64) return;
  new Audio(`data:audio/mpeg;base64,${b64}`).play().catch(() => {});
}

export default function Messages({ fetchImpl, pendingQuestion, onPendingSent, onBack }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const status = useStatus(busy);
  const sentPending = useRef(false);
  const end = useRef(null);

  const add = (...items) => setMessages((prev) => [...prev, ...items]);

  const ask = useCallback(
    async (question) => {
      const q = question.trim();
      if (!q || busy) return;
      add({ role: "user", text: q });
      setBusy(true);
      try {
        add({ role: "bot", text: await askChat(q, fetchImpl) });
      } catch (err) {
        add({ role: "error", text: err.message });
      } finally {
        setBusy(false);
      }
    },
    [busy, fetchImpl],
  );

  const onRecording = useCallback(
    async (blob, type) => {
      setBusy(true);
      try {
        const reply = await sendVoice(blob, type, fetchImpl);
        add({ role: "user", text: reply.transcript || "(couldn't make that out)" }, { role: "bot", text: reply.answer });
        playAudio(reply.audio_b64);
      } catch (err) {
        add({ role: "error", text: err.message });
      } finally {
        setBusy(false);
      }
    },
    [fetchImpl],
  );
  const mic = useRecorder(onRecording);

  useEffect(() => {
    if (pendingQuestion && !sentPending.current) {
      sentPending.current = true;
      onPendingSent();
      ask(pendingQuestion);
    }
  }, [pendingQuestion, onPendingSent, ask]);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [messages, status]);

  const submit = (e) => {
    e.preventDefault();
    ask(draft);
    setDraft("");
  };

  return (
    <ScreenShell title="messages" onBack={onBack} className="messages">
      <div className="chat-log" role="log" aria-live="polite" aria-label="conversation">
        {messages.length === 0 && (
          <div className="intro">
            <p className="muted">
              Ask whether Patrick is a fit. Answers come only from his profile; if it isn't there, the bot says so.
            </p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="pill" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.text} />
        ))}
        {status && <p className="typing">{status}</p>}
        {mic.error && <Bubble role="error" text={mic.error} />}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={submit}>
        <button
          type="button"
          className={`mic ${mic.recording ? "mic-on" : ""}`}
          aria-label={mic.recording ? "stop recording and send" : "record a question"}
          aria-pressed={mic.recording}
          onClick={mic.toggle}
          disabled={busy && !mic.recording}
        >
          <svg aria-hidden="true" viewBox="0 0 16 20" width="14" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="1" width="6" height="11" rx="3" />
            <path d="M2 9a6 6 0 0 0 12 0M8 15v4" strokeLinecap="round" />
          </svg>
        </button>
        <label className="sr-only" htmlFor="question">
          your question
        </label>
        <input
          id="question"
          type="text"
          placeholder="ask about patrick"
          value={draft}
          maxLength={500}
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="send" disabled={busy || !draft.trim()} aria-label="send">
          ↑
        </button>
      </form>
    </ScreenShell>
  );
}
