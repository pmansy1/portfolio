import ScreenShell from "../components/ScreenShell.jsx";

const REPO = "https://github.com/pmansy1/portfolio";
const THEMES = ["system", "light", "dark"];

export default function Settings({ theme, setTheme, onBack }) {
  return (
    <ScreenShell title="settings" onBack={onBack}>
      <fieldset className="theme-picker">
        <legend className="section">appearance</legend>
        {THEMES.map((t) => (
          <label key={t} className="radio">
            <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => setTheme(t)} />
            {t}
          </label>
        ))}
      </fieldset>

      <h3 className="section">how the chatbot works</h3>
      <p>
        It answers only from a profile Patrick wrote: his shipped projects, what he's learning, and what he has
        deliberately not done yet. If something isn't there, it says so instead of guessing.
      </p>
      <p>
        It's tested against questions built to make it bluff (flattery, false premises, skills he doesn't have), on two
        models, with every failure kept in the record.
      </p>
      <p className="links">
        <a href={`${REPO}/tree/main/tests/adversarial`} target="_blank" rel="noreferrer">
          test results
        </a>
        <a href={REPO} target="_blank" rel="noreferrer">
          source
        </a>
      </p>
    </ScreenShell>
  );
}
