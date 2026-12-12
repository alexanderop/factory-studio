import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "editor", test: /node_modules\/(?:@codemirror|@lezer)\// },
            { name: "validation", test: /node_modules\/(?:ajv|yaml)\// },
            { name: "runtime", test: /node_modules\/(?:effect|@effect)\// },
          ],
        },
      },
    },
  },
});
