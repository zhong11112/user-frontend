import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: {
      input: fileURLToPath(new URL("./workspace.html", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    open: "/workspace.html",
    proxy: {
      "/user-directory-api": process.env.USER_DIRECTORY_API_ORIGIN || "http://127.0.0.1:20020",
    },
  },
});
