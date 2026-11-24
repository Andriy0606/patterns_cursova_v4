import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/health": "http://127.0.0.1:3001",
      "/register": "http://127.0.0.1:3001",
      "/login": "http://127.0.0.1:3001",
    },
  },
});
