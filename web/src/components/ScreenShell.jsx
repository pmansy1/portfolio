import { useEffect, useRef } from "react";

/** Every app screen: a back button, a title that takes focus on open, and the content. */
export default function ScreenShell({ title, onBack, children, className = "" }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <section className={`screen ${className}`} aria-labelledby="screen-title">
      <header className="screen-header">
        <button type="button" className="back" onClick={onBack} aria-label="back to home">
          ‹ home
        </button>
        <h2 id="screen-title" tabIndex={-1} ref={heading}>
          {title}
        </h2>
      </header>
      <div className="screen-body">{children}</div>
    </section>
  );
}

/** Loading and error states for screens that need the profile. */
export function ProfileGate({ state, children }) {
  if (state.loading) return <p className="muted">loading…</p>;
  if (state.error || !state.profile) {
    return (
      <div className="gate-error" role="alert">
        <p>Couldn't load Patrick's profile.</p>
        <button type="button" className="pill" onClick={state.retry}>
          try again
        </button>
      </div>
    );
  }
  return children(state.profile);
}
