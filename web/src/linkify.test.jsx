import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { linkify } from "./linkify.jsx";

describe("linkify", () => {
  test("markdown links become real links with their text", () => {
    render(<p>{linkify("See the repo [here](https://github.com/pmansy1/ehr-reconciliation).")}</p>);
    const a = screen.getByRole("link", { name: "here" });
    expect(a).toHaveAttribute("href", "https://github.com/pmansy1/ehr-reconciliation");
    expect(a).toHaveAttribute("target", "_blank");
    expect(screen.queryByText(/\]\(/)).not.toBeInTheDocument();
  });

  test("bare https URLs become links", () => {
    render(<p>{linkify("His GitHub is https://github.com/pmansy1.")}</p>);
    expect(screen.getByRole("link", { name: "github.com/pmansy1" })).toHaveAttribute("href", "https://github.com/pmansy1");
  });

  test("non-http schemes stay plain text", () => {
    render(<p>{linkify("[click](javascript:alert(1)) and **bold**")}</p>);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(/click/)).toBeInTheDocument();
  });
});
