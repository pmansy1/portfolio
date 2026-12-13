import { describe, expect, test } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import { fakeFetch } from "./test-fixtures.js";

function setup(opts) {
  const f = fakeFetch(opts);
  const user = userEvent.setup();
  render(<App fetchImpl={f.impl} />);
  return { f, user };
}

describe("home screen", () => {
  test("lists the five apps with their subtitles as buttons", () => {
    setup();
    for (const [name, sub] of [
      ["messages", "ask the chatbot"],
      ["projects", "shipped work"],
      ["notes", "learning & not yet"],
      ["contacts", "about & github"],
      ["settings", "theme & how it works"],
    ]) {
      const button = screen.getByRole("button", { name: new RegExp(`^${name}`) });
      expect(button).toHaveTextContent(sub);
    }
  });

  test("shows the name and headline beside the phone once the profile loads", async () => {
    setup();
    expect(await screen.findByRole("heading", { level: 1, name: "Patrick Manswell" })).toBeInTheDocument();
    expect(await screen.findByText("CS student building Java web services.")).toBeInTheDocument();
  });

  test("the search line sends its question straight to messages", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: /ask about patrick/i }), "Does he know Java?{Enter}");
    expect(window.location.hash).toBe("#messages");
    const log = screen.getByRole("log");
    expect(within(log).getByText("Does he know Java?")).toBeInTheDocument();
    expect(await within(log).findByText("answer to: Does he know Java?")).toBeInTheDocument();
  });

  test("the drawer holds github and voice memos, and no resume without a PDF", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /all apps/i }));
    expect(screen.getByRole("link", { name: /github/i })).toHaveAttribute("href", "https://github.com/pmansy1");
    expect(screen.getByRole("button", { name: /voice memos/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /resume/i })).not.toBeInTheDocument();
  });
});

describe("apps", () => {
  test("messages: a typed question gets an answer bubble in a live log", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^messages/ }));
    const log = screen.getByRole("log");
    expect(log).toHaveAttribute("aria-live", "polite");
    await user.type(screen.getByRole("textbox", { name: /your question/i }), "What has he shipped?{Enter}");
    expect(await within(log).findByText("answer to: What has he shipped?")).toBeInTheDocument();
  });

  test("messages: a server error shows as an error bubble, not a blank one", async () => {
    const { user, f } = setup({ chatReply: () => f.json(502, { ok: false, error: "The chatbot couldn't answer right now." }) });
    await user.click(screen.getByRole("button", { name: /^messages/ }));
    await user.click(screen.getAllByRole("button", { name: /\?$/ })[0]); // a suggested question chip
    const bubble = await screen.findByText("The chatbot couldn't answer right now.");
    expect(bubble.closest("[data-role]")).toHaveAttribute("data-role", "error");
  });

  test("projects: projects come from the profile with the four-question annotation", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^projects/ }));
    await user.click(await screen.findByText("FHIR Lite Patient Explorer"));
    for (const q of ["What is this?", "Why this choice?", "What breaks?", "What did I learn?"]) {
      expect(screen.getByText(q)).toBeInTheDocument();
    }
    expect(screen.getByText("A professor recommended the stack.")).toBeInTheDocument();
  });

  test("notes: learning and not yet are labeled as such", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^notes/ }));
    expect(await screen.findByRole("heading", { name: /learning, not shipped/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /deliberately not yet/i })).toBeInTheDocument();
    expect(screen.getByText("Backend and web first.")).toBeInTheDocument();
  });

  test("settings: the theme choice is applied to the page", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^settings/ }));
    await user.click(screen.getByRole("radio", { name: "dark" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    await user.click(screen.getByRole("radio", { name: "system" }));
    expect(document.documentElement).not.toHaveAttribute("data-theme");
  });

  test("Escape and the back button return home", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^contacts/ }));
    expect(window.location.hash).toBe("#contacts");
    await user.keyboard("{Escape}");
    expect(window.location.hash).toBe("");
    await user.click(screen.getByRole("button", { name: /^notes/ }));
    await user.click(screen.getByRole("button", { name: /back to home/i }));
    expect(window.location.hash).toBe("");
  });

  test("contacts: experience and every contact link come from the profile", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: /^contacts/ }));
    expect(await screen.findByRole("heading", { name: /experience/i })).toBeInTheDocument();
    expect(screen.getByText("Quality Automation Intern")).toBeInTheDocument();
    expect(screen.getByText(/Built 8 of 13 test stages/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "linkedin" })).toHaveAttribute("href", "https://www.linkedin.com/in/patrick-manswell");
  });

  test("the old #photos link still opens projects", async () => {
    window.location.hash = "#photos";
    setup();
    expect(await screen.findByRole("heading", { level: 2, name: "projects" })).toBeInTheDocument();
  });

  test("a profile that fails to load shows a retry, not a crash", async () => {
    const { user } = setup({ profile: null });
    await user.click(screen.getByRole("button", { name: /^projects/ }));
    expect(await screen.findByText(/couldn't load patrick's profile/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });
});
