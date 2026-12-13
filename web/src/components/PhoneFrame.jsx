import { useClock } from "../hooks.js";

function StatusBar() {
  const time = useClock();
  return (
    <div className="status-bar" aria-hidden="true">
      <span className="status-time">{time}</span>
      <span className="notch" />
      <span className="status-icons">
        <svg viewBox="0 0 18 12" width="18" height="12">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 16 12" width="16" height="12" fill="none" strokeWidth="2" strokeLinecap="round">
          <path d="M1 4.5a10 10 0 0 1 14 0M3.5 7a6.5 6.5 0 0 1 9 0" stroke="currentColor" />
          <circle cx="8" cy="10" r="1.5" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 26 12" width="26" height="12">
          <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.5" />
          <rect x="2" y="2" width="17" height="8" rx="2" />
          <rect x="23.5" y="4" width="2" height="4" rx="1" opacity="0.5" />
        </svg>
      </span>
    </div>
  );
}

/** The decorative phone body. Hidden from screen readers; only the screen inside is content. */
export default function PhoneFrame({ children }) {
  return (
    <div className="phone">
      <div className="phone-body" aria-hidden="true">
        <span className="side-button side-left-1" />
        <span className="side-button side-left-2" />
        <span className="side-button side-right" />
      </div>
      <div className="phone-screen">
        <StatusBar />
        <div className="phone-content">{children}</div>
        <span className="home-indicator" aria-hidden="true" />
      </div>
    </div>
  );
}
