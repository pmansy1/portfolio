import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

globalThis.__HAS_RESUME__ = false;
afterEach(() => {
  cleanup();
  window.location.hash = "";
});
