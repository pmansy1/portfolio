import ScreenShell, { ProfileGate } from "../components/ScreenShell.jsx";

const ANNOTATION = [
  ["what_is_this", "What is this?"],
  ["why_this_choice", "Why this choice?"],
  ["what_breaks", "What breaks?"],
  ["what_did_i_learn", "What did I learn?"],
];

const list = (v) => (Array.isArray(v) ? v : []);

function Project({ p }) {
  return (
    <details className="card">
      <summary>
        <span className="card-title">{p.name}</span>
        <span className="card-meta">
          {p.context} · {p.date}
        </span>
      </summary>
      <p className="muted">{p.my_role}</p>
      <p className="tags">{list(p.stack).join(" · ")}</p>
      <dl className="annotation">
        {ANNOTATION.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{p.annotation?.[key]}</dd>
          </div>
        ))}
      </dl>
      <p className="evidence">
        <span className="label">evidence</span> {p.evidence}
      </p>
      <p className="links">
        {p.repo && (
          <a href={p.repo} target="_blank" rel="noreferrer">
            repo
          </a>
        )}
        {p.live_url && (
          <a href={p.live_url} target="_blank" rel="noreferrer">
            live demo
          </a>
        )}
      </p>
    </details>
  );
}

export function Projects({ profileState, onBack }) {
  return (
    <ScreenShell title="projects" onBack={onBack}>
      <ProfileGate state={profileState}>
        {(profile) => (
          <>
            <p className="muted">Shipped projects. Open one for the four questions.</p>
            {list(profile.projects).map((p) => (
              <Project key={p.id} p={p} />
            ))}
          </>
        )}
      </ProfileGate>
    </ScreenShell>
  );
}

export function Notes({ profileState, onBack }) {
  return (
    <ScreenShell title="notes" onBack={onBack}>
      <ProfileGate state={profileState}>
        {(profile) => (
          <>
            <h3 className="section">learning, not shipped</h3>
            {list(profile.learning).map((l) => (
              <article key={l.name} className="note">
                <h4>{l.name}</h4>
                <p className="muted">since {l.started}</p>
                <p>{l.what_i_have_done_so_far}</p>
              </article>
            ))}
            <h3 className="section">deliberately not yet</h3>
            {list(profile.not_yet).map((n) => (
              <article key={n.name} className="note">
                <h4>{n.name}</h4>
                <p>{n.why_not_yet}</p>
              </article>
            ))}
          </>
        )}
      </ProfileGate>
    </ScreenShell>
  );
}

export function Contacts({ profileState, onBack }) {
  return (
    <ScreenShell title="contacts" onBack={onBack}>
      <ProfileGate state={profileState}>
        {({ person = {}, skills, experience }) => (
          <>
            <article className="contact-card">
              <h3>{person.name}</h3>
              <p>{person.headline}</p>
              <p className="muted">
                {person.school} · {person.graduation}
              </p>
            </article>
            <h3 className="section">looking for</h3>
            <p>{person.looking_for}</p>
            {list(experience).length > 0 && (
              <>
                <h3 className="section">experience</h3>
                {list(experience).map((job) => (
                  <article key={job.id} className="note">
                    <h4>{job.role}</h4>
                    <p className="muted">
                      {job.org} · {job.dates}
                    </p>
                    <ul className="bullets">
                      {list(job.what_i_did).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </>
            )}
            <h3 className="section">shipped skills</h3>
            <p className="tags">{list(skills).map((s) => s.name).join(" · ")}</p>
            <h3 className="section">reach him</h3>
            <ul className="plain">
              {Object.entries(person.contact ?? {}).map(([kind, url]) => (
                <li key={kind}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {kind}
                  </a>
                </li>
              ))}
              {__HAS_RESUME__ && (
                <li>
                  <a href="/resume.pdf" target="_blank" rel="noreferrer">
                    resume (pdf)
                  </a>
                </li>
              )}
            </ul>
          </>
        )}
      </ProfileGate>
    </ScreenShell>
  );
}
