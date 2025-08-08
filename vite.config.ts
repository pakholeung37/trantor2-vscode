import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "../dist/playground",
    rollupOptions: {
      input: {
        main: "playground/index.html",
      },
    },
  },
});
