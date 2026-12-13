import { useCallback, useEffect, useState } from "react";
import PhoneFrame from "./components/PhoneFrame.jsx";
import Home from "./screens/Home.jsx";
import Messages from "./screens/Messages.jsx";
import { Contacts, Notes, Projects } from "./screens/ProfileScreens.jsx";
import Settings from "./screens/Settings.jsx";
import Voice from "./screens/Voice.jsx";
import { useProfile, useScreen, useTheme } from "./hooks.js";

const FALLBACK_NAME = "Patrick Manswell";

function Backdrop({ person }) {
  return (
    <header className="backdrop">
      <h1>{person?.name ?? FALLBACK_NAME}</h1>
      {person?.headline && <p className="headline">{person.headline}</p>}
      <p className="hint">Tap an app on the phone, or ask the chatbot anything about my work.</p>
    </header>
  );
}

export default function App({ fetchImpl = fetch }) {
  const [screen, go] = useScreen();
  const [theme, setTheme] = useTheme();
  const profileState = useProfile(fetchImpl);
  const [pendingQuestion, setPendingQuestion] = useState(null);
  const home = useCallback(() => go("home"), [go]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && screen !== "home") home();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, home]);

  const askFromSearch = (q) => {
    setPendingQuestion(q);
    go("messages");
  };
  const clearPending = useCallback(() => setPendingQuestion(null), []);

  const person = profileState.profile?.person;
  const screens = {
    home: <Home go={go} onAsk={askFromSearch} github={person?.contact?.github} />,
    messages: (
      <Messages fetchImpl={fetchImpl} pendingQuestion={pendingQuestion} onPendingSent={clearPending} onBack={home} />
    ),
    projects: <Projects profileState={profileState} onBack={home} />,
    notes: <Notes profileState={profileState} onBack={home} />,
    contacts: <Contacts profileState={profileState} onBack={home} />,
    settings: <Settings theme={theme} setTheme={setTheme} onBack={home} />,
    voice: <Voice fetchImpl={fetchImpl} onBack={home} />,
  };

  return (
    <div className="page">
      <Backdrop person={person} />
      <main className="stage">
        <PhoneFrame>
          <div key={screen} className={screen === "home" ? "view view-home" : "view view-app"}>
            {screens[screen]}
          </div>
        </PhoneFrame>
      </main>
    </div>
  );
}
