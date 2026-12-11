// A small profile in the real schema, for component tests. No network.
export const PROFILE = {
  schema_version: 1,
  person: {
    name: "Patrick Manswell",
    headline: "CS student building Java web services.",
    school: "Trinity College",
    graduation: "May 2027",
    looking_for: "Software engineering roles on the East Coast.",
    contact: { github: "https://github.com/pmansy1", linkedin: "https://www.linkedin.com/in/patrick-manswell" },
  },
  projects: [
    {
      id: "fhir",
      name: "FHIR Lite Patient Explorer",
      date: "2025-10",
      context: "personal",
      my_role: "Solo: built the Spring Boot backend.",
      stack: ["Java 21", "Spring Boot"],
      evidence: "Public repo. No automated tests.",
      annotation: {
        what_is_this: "A personal project to learn Spring Boot.",
        why_this_choice: "A professor recommended the stack.",
        what_breaks: "No automated tests.",
        what_did_i_learn: "Core backend skills.",
      },
    },
  ],
  experience: [
    {
      id: "ticketnetwork",
      org: "TicketNetwork",
      role: "Quality Automation Intern",
      dates: "2026-06 to 2026-08; 2026-10 to present",
      what_i_did: ["Built 8 of 13 test stages in the first AWS-based automation suite."],
    },
  ],
  skills: [{ name: "Java", evidence: ["fhir"] }],
  learning: [{ name: "AI integration", started: "2026-09", what_i_have_done_so_far: "Course labs." }],
  not_yet: [{ name: "Native mobile development", why_not_yet: "Backend and web first." }],
};

const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

/** A fake fetch: profile always loads; chat answers from `chatReply` (a function of the question). */
export function fakeFetch({ chatReply = (q) => json(200, { ok: true, answer: `answer to: ${q}` }), profile = PROFILE } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, init });
    if (url === "/api/profile") return profile ? json(200, profile) : json(503, { ok: false, error: "down" });
    if (url === "/api/chat") return chatReply(JSON.parse(init.body).question);
    return json(404, { ok: false, error: "not found" });
  };
  return { impl, calls, json };
}
