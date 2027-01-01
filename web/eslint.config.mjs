import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // What scripts/sky-preview draws.
    ".sky-preview/**",
  ]),
  // The sky pages: their pictures are ready-made small webp files that engine and css place, so
  // next/image has nothing to add.
  { files: ["src/sky/**"], rules: { "@next/next/no-img-element": "off" } },
  // The engine is carried over from the design's own scripts (src/sky/README.md) and keeps their way
  // of writing, so later repairs can still be merged in.
  {
    files: ["src/sky/**/*.js"],
    rules: {
      "@typescript-eslint/no-unused-expressions": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
    },
  },
]);

export default eslintConfig;
