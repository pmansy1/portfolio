import { describe, expect, test } from "vitest";
import { askChat, fetchProfile, sendVoice } from "./api.js";
import { fakeFetch, PROFILE } from "./test-fixtures.js";

describe("api", () => {
  test("askChat posts the question as JSON to /api/chat and returns the answer", async () => {
    const f = fakeFetch();
    const answer = await askChat("Has he used Java?", f.impl);
    expect(answer).toBe("answer to: Has he used Java?");
    expect(f.calls[0].url).toBe("/api/chat");
    expect(f.calls[0].init.method).toBe("POST");
    expect(f.calls[0].init.headers["Content-Type"]).toBe("application/json");
  });

  test("askChat throws the server's friendly error on a non-2xx reply", async () => {
    const f = fakeFetch({ chatReply: () => f.json(502, { ok: false, error: "The chatbot couldn't answer right now." }) });
    await expect(askChat("q", f.impl)).rejects.toThrow("The chatbot couldn't answer right now.");
  });

  test("askChat gives a generic message when the network fails", async () => {
    const failing = async () => {
      throw new TypeError("Failed to fetch");
    };
    await expect(askChat("q", failing)).rejects.toThrow(/couldn't reach the chatbot/i);
  });

  test("sendVoice says plainly when the voice server isn't running", async () => {
    const down = async () => ({ ok: false, status: 500, json: async () => { throw new Error("no body"); } });
    await expect(sendVoice(new Blob(["x"]), "audio/webm", down)).rejects.toThrow(/voice isn't available right now/i);
  });

  test("fetchProfile returns the profile, or throws a friendly error", async () => {
    expect(await fetchProfile(fakeFetch().impl)).toEqual(PROFILE);
    await expect(fetchProfile(fakeFetch({ profile: null }).impl)).rejects.toThrow(/couldn't load/i);
  });
});
