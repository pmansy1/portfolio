import { useState } from "react";

export const APPS = [
  { id: "messages", sub: "ask the chatbot" },
  { id: "projects", sub: "shipped work" },
  { id: "notes", sub: "learning & not yet" },
  { id: "contacts", sub: "about & github" },
  { id: "settings", sub: "theme & how it works" },
];

function Drawer({ github, onVoice, onClose }) {
  return (
    <div className="drawer" role="dialog" aria-label="all apps">
      <ul className="app-list app-list-small">
        {github && (
          <li>
            <a className="app" href={github} target="_blank" rel="noreferrer">
              <span className="app-name">github</span>
              <span className="app-sub">opens in a new tab</span>
            </a>
          </li>
        )}
        <li>
          <button type="button" className="app" onClick={onVoice}>
            <span className="app-name">voice memos</span>
            <span className="app-sub">ask by speaking</span>
          </button>
        </li>
        {__HAS_RESUME__ && (
          <li>
            <a className="app" href="/resume.pdf" target="_blank" rel="noreferrer">
              <span className="app-name">resume</span>
              <span className="app-sub">pdf</span>
            </a>
          </li>
        )}
      </ul>
      <button type="button" className="drawer-close" onClick={onClose}>
        close
      </button>
    </div>
  );
}

export default function Home({ go, onAsk, github }) {
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) onAsk(q);
  };

  return (
    <nav className="home" aria-label="apps">
      <ul className="app-list">
        {APPS.map((app) => (
          <li key={app.id}>
            <button type="button" className="app" onClick={() => go(app.id)}>
              <span className="app-name">{app.id}</span>
              <span className="app-sub">{app.sub}</span>
            </button>
          </li>
        ))}
      </ul>

      <form className="search" role="search" onSubmit={submit}>
        <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="7" cy="7" r="5" />
          <path d="M11 11l4 4" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          aria-label="ask about patrick"
          placeholder="ask about patrick"
          value={query}
          maxLength={500}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>

      <button
        type="button"
        className="drawer-toggle"
        aria-label="all apps"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen((open) => !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 20 14" width="20" height="14">
          <rect y="0" width="20" height="2" rx="1" />
          <rect y="6" width="20" height="2" rx="1" />
          <rect y="12" width="20" height="2" rx="1" />
        </svg>
      </button>

      {drawerOpen && <Drawer github={github} onVoice={() => go("voice")} onClose={() => setDrawerOpen(false)} />}
    </nav>
  );
}
