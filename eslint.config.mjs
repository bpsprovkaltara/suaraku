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
    // Generated Prisma client (mirrors .gitignore /src/generated/prisma).
    "src/generated/**",
    // Reference UI mockups (HTML+JSX), not application source — kept verbatim.
    "ui_kits/**",
    // Git worktrees yang dibuat agent di .claude/worktrees/ adalah working copy
    // lain, bukan sumber aplikasi — jangan di-lint (menjaring ui_kits dsb.).
    ".claude/worktrees/**",
  ]),
]);

export default eslintConfig;
