// The only network code in the site. Every call goes to /api/* on this origin; the key never reaches the browser.

const NETWORK_ERROR = "Couldn't reach the chatbot. Check your connection and try again.";
const PROFILE_ERROR = "Couldn't load Patrick's profile.";

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function askChat(question, fetchImpl = fetch) {
  let res;
  try {
    res = await fetchImpl("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }
  const body = await readJson(res);
  if (!res.ok || body.ok !== true) {
    throw new Error(body.error ?? "The chatbot couldn't answer right now. Please try again.");
  }
  return body.answer;
}

export async function fetchProfile(fetchImpl = fetch) {
  let res;
  try {
    res = await fetchImpl("/api/profile");
  } catch {
    throw new Error(PROFILE_ERROR);
  }
  if (!res.ok) throw new Error(PROFILE_ERROR);
  return readJson(res);
}

/** Sends a recording to the voice route; resolves to { transcript, answer, audio_b64 }. */
export async function sendVoice(blob, type, fetchImpl = fetch) {
  let res;
  try {
    res = await fetchImpl("/api/voice", { method: "POST", headers: { "Content-Type": type }, body: blob });
  } catch {
    throw new Error("Voice isn't available right now. Try typing instead.");
  }
  const body = await readJson(res);
  if (res.status === 404) throw new Error("Voice isn't available on this site yet. Try typing instead.");
  if (!res.ok && !body.error) throw new Error("Voice isn't available right now (the voice server isn't answering). Try typing instead.");
  if (!res.ok) throw new Error(body.error);
  return body;
}
