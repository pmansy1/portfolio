import { existsSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const JAVA_API = process.env.CHAT_API_ORIGIN ?? "http://localhost:8080";
const VOICE_API = process.env.VOICE_API_ORIGIN ?? "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  define: {
    // The resume entry appears only when a PDF was deliberately put in public/ (spec component 5).
    __HAS_RESUME__: JSON.stringify(existsSync(new URL("./public/resume.pdf", import.meta.url))),
  },
  server: {
    port: 5173,
    proxy: {
      "/api/chat": JAVA_API,
      "/api/profile": JAVA_API,
      "/api/voice": VOICE_API,
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.js"],
    globals: false,
  },
});
