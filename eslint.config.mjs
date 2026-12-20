import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import vitest from "@vitest/eslint-plugin";
import playwright from "eslint-plugin-playwright";
import comments from "@eslint-community/eslint-plugin-eslint-comments";

import {
  escapeGlob,
  LAYER_ALLOWLIST,
  LAYER_MAX,
  SIZE_ALLOWLIST,
  SIZE_MAX,
  CLIENT_FETCH_ALLOWLIST,
  CLIENT_FETCH_MAX,
} from "./eslint.legacy-allowlist.mjs";

// Pagar hanya berguna kalau daftar pengecualiannya tak diam-diam membesar.
// Gagal saat memuat konfigurasi = gagal di CI, sebelum satu file pun dilint.
function assertAllowlist(name, list, max) {
  if (list.length > max) {
    throw new Error(
      `${name}: ${list.length} entri melebihi batas ${max}. ` +
        `Daftar pengecualian hanya boleh menyusut — lihat eslint.legacy-allowlist.mjs.`,
    );
  }
}

assertAllowlist("LAYER_ALLOWLIST", LAYER_ALLOWLIST, LAYER_MAX);
assertAllowlist("SIZE_ALLOWLIST", SIZE_ALLOWLIST, SIZE_MAX);
assertAllowlist("CLIENT_FETCH_ALLOWLIST", CLIENT_FETCH_ALLOWLIST, CLIENT_FETCH_MAX);

const FRAMEWORK_MODULES = [
  "next",
  "next/*",
  "next-auth",
  "next-auth/*",
  "@prisma/client",
  "react",
  "react-dom",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "coverage/**",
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
    // Salinan registry DS (ADR 0003 repo DS): di-lint & dites di repo DS, jangan diedit di sini.
    "src/presentation/components/ui/**",
    "src/presentation/components/patterns/**",
    "src/presentation/hooks/use-toast.ts",
    "src/presentation/hooks/use-persisted-collapsed.ts",
    "src/presentation/lib/utils.ts",
  ]),

  // ---- Pagar arsitektur -------------------------------------------------
  // Arah dependensi: app/ & presentation/ -> application/composition -> core/
  //                  infrastructure/ -> core/   (tak pernah sebaliknya)
  // Lihat docs/refactor/ARCHITECTURE.md.

  {
    name: "arsitektur/core-bebas-lapisan-luar",
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "**/generated/**",
                "**/infrastructure/**",
                "**/application/**",
                "**/presentation/**",
                "**/interface-adapters/**",
              ],
              message:
                "core/ adalah lapisan terdalam: ia tak boleh tahu soal database, framework, atau UI. Definisikan antarmuka di core/repositories/ dan implementasikan di infrastructure/.",
            },
            {
              group: FRAMEWORK_MODULES,
              message:
                "core/ harus bisa diuji tanpa Next, Prisma, maupun React. Pindahkan yang butuh framework ke application/ atau infrastructure/.",
            },
          ],
        },
      ],
    },
  },

  {
    name: "arsitektur/app-lewat-composition",
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/infrastructure/database/**", "**/generated/**"],
              message:
                "app/ tidak merakit infrastruktur sendiri. Panggil use case lewat application/composition/.",
            },
            {
              group: ["@/core/use-cases/**"],
              // Tipe hasil (DTO, view) boleh menyeberang; yang dilarang adalah
              // meng-instansiasi use case di luar composition root.
              allowTypeImports: true,
              message:
                "Use case dirakit di application/composition/, bukan di-instansiasi langsung dari app/.",
            },
          ],
        },
      ],
    },
  },

  {
    name: "arsitektur/presentation-tanpa-infrastruktur",
    files: ["src/presentation/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/infrastructure/**", "**/generated/**"],
              message:
                "presentation/ hanya merender. Data masuk sebagai prop dari Server Component, atau lewat hook yang memanggil endpoint.",
            },
            {
              group: ["@/core/use-cases/**"],
              // Hook boleh mengimpor tipe hasil endpoint; yang dilarang adalah
              // menjalankan use case di sisi klien.
              allowTypeImports: true,
              message:
                "Use case dijalankan di server lewat application/composition/, bukan dari komponen atau hook.",
            },
          ],
        },
      ],
    },
  },

  {
    name: "arsitektur/server-action-tak-menyentuh-db",
    files: ["src/**/actions.{ts,tsx}", "src/**/*.actions.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/infrastructure/database/**", "**/generated/**"],
              message:
                "Server Action adalah pembungkus tipis: panggil use case lewat application/composition/, jangan sentuh Prisma langsung.",
            },
          ],
        },
      ],
    },
  },

  {
    name: "arsitektur/data-awal-halaman-dari-server",
    files: ["src/app/**/page.tsx", "src/app/**/layout.tsx"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@tanstack/react-query",
              message:
                "Data awal halaman diambil Server Component langsung lewat composition. React Query hanya untuk kebutuhan klien sejati (polling, optimistic update, infinite scroll).",
            },
            {
              name: "swr",
              message:
                "Data awal halaman diambil Server Component langsung lewat composition.",
            },
          ],
        },
      ],
    },
  },

  {
    name: "ds/chrome-tanpa-class-legacy",
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Literal[value=/t-(modal|drawer|notif|tsearch|tabs)(-|\\b)/]",
          message:
            "Class chrome overlay/tab legacy dilarang. Pakai ConfirmDialog, FormSheet/FormDialog, CommandSearch, atau Tabs DS.",
        },
        {
          selector:
            "TemplateElement[value.raw=/t-(modal|drawer|notif|tsearch|tabs)(-|\\b)/]",
          message:
            "Class chrome overlay/tab legacy dilarang. Pakai ConfirmDialog, FormSheet/FormDialog, CommandSearch, atau Tabs DS.",
        },
      ],
    },
  },

  {
    name: "arsitektur/batas-ukuran-file",
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/generated/**"],
    rules: {
      "max-lines": [
        "error",
        { max: 600, skipBlankLines: true, skipComments: true },
      ],
    },
  },

  // ---- Pengecualian sementara -------------------------------------------
  // Blok ini mematikan pagar untuk file lama. Ia harus mengecil tiap PR.

  ...(LAYER_ALLOWLIST.length
    ? [
        {
          name: "arsitektur/pengecualian-lapisan",
          files: LAYER_ALLOWLIST.map(escapeGlob),
          rules: { "@typescript-eslint/no-restricted-imports": "off" },
        },
      ]
    : []),

  ...(SIZE_ALLOWLIST.length
    ? [
        {
          name: "arsitektur/pengecualian-ukuran",
          files: SIZE_ALLOWLIST.map(escapeGlob),
          rules: { "max-lines": "off" },
        },
      ]
    : []),

  ...(CLIENT_FETCH_ALLOWLIST.length
    ? [
        {
          name: "arsitektur/pengecualian-fetch-klien",
          files: CLIENT_FETCH_ALLOWLIST.map(escapeGlob),
          rules: { "@typescript-eslint/no-restricted-imports": "off" },
        },
      ]
    : []),

  // ---- Aturan test (TESTING.md §5b) --------------------------------------
  // Test yang tak menegaskan apa pun, test fokus/skip, dan tunggu tetap
  // adalah test palsu; aturan ini error, bukan warning.
  {
    name: "test/bun",
    files: ["tests/**/*.{ts,tsx}"],
    plugins: { vitest },
    settings: { vitest: { vitestImports: ["bun:test"] } },
    rules: {
      "vitest/expect-expect": ["error", { assertFunctionNames: ["expect", "expect*", "assert", "assert.*"] }],
      "vitest/no-focused-tests": "error",
      "vitest/no-disabled-tests": "error",
      "vitest/no-conditional-expect": "error",
      // expect() menerima pesan kegagalan sebagai argumen kedua.
      "vitest/valid-expect": ["error", { maxArgs: 2 }],
      "vitest/no-identical-title": "error",
    },
  },
  {
    name: "test/playwright",
    files: ["e2e/**/*.ts"],
    ...playwright.configs["flat/recommended"],
    rules: {
      ...playwright.configs["flat/recommended"].rules,
      // Helper e2e yang menegaskan hasil (berisi expect) dihitung sebagai assertion.
      "playwright/expect-expect": ["error", { assertFunctionNames: ["expectHome", "checkAccessibility"] }],
      "playwright/no-wait-for-timeout": "error",
      "playwright/no-force-option": "error",
      "playwright/no-focused-test": "error",
      "playwright/no-skipped-test": "error",
      "playwright/no-networkidle": "error",
      "playwright/prefer-web-first-assertions": "error",
      "playwright/no-conditional-in-test": "error",
    },
  },
  {
    // Setiap eslint-disable di test wajib menyebut alasannya (dan issue bila skip).
    name: "test/eslint-comments",
    files: ["tests/**/*.{ts,tsx}", "e2e/**/*.ts"],
    plugins: { "@eslint-community/eslint-comments": comments },
    rules: { "@eslint-community/eslint-comments/require-description": "error" },
  },
]);

export default eslintConfig;
