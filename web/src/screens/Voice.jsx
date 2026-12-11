import { useCallback, useState } from "react";
import ScreenShell from "../components/ScreenShell.jsx";
import { sendVoice } from "../api.js";
import { useRecorder } from "../hooks.js";

export default function Voice({ fetchImpl, onBack }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const onRecording = useCallback(
    async (blob, type) => {
      setBusy(true);
      setError(null);
      try {
        const reply = await sendVoice(blob, type, fetchImpl);
        setResult(reply);
        if (reply.audio_b64) new Audio(`data:audio/mpeg;base64,${reply.audio_b64}`).play().catch(() => {});
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    },
    [fetchImpl],
  );
  const mic = useRecorder(onRecording);
  const shownError = error ?? mic.error;

  return (
    <ScreenShell title="voice memos" onBack={onBack} className="voice">
      <p className="muted">Press, ask a question out loud, press again to send. The answer is read back.</p>
      <button
        type="button"
        className={`record ${mic.recording ? "record-on" : ""}`}
        aria-pressed={mic.recording}
        onClick={mic.toggle}
        disabled={busy}
      >
        {mic.recording ? "stop & send" : busy ? "listening back…" : "record"}
      </button>
      <div aria-live="polite">
        {shownError && (
          <p className="bubble bubble-error" data-role="error">
            {shownError}
          </p>
        )}
        {result && (
          <>
            <p className="label">you said</p>
            <p>{result.transcript || "(couldn't make that out)"}</p>
            <p className="label">answer</p>
            <p>{result.answer}</p>
          </>
        )}
      </div>
    </ScreenShell>
  );
}
