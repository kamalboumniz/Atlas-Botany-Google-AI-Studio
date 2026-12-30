import js from '@eslint/js';
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const JS_TS_FILES = ['**/*.{ts,tsx,js,mjs,cjs}'];
const TS_FILES = ['**/*.{ts,tsx}'];
const JS_FILES = ['**/*.{js,mjs,cjs}'];

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'public/**',
      '.aistudio/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },

  // Existing Firebase Firestore Security Rules linter (firestore.rules)
  firebaseRulesPlugin.configs['flat/recommended'],

  // Base JavaScript recommended rules (scoped to JS/TS files only)
  {
    ...js.configs.recommended,
    files: JS_TS_FILES,
  },

  // TypeScript recommended rules (scoped to TS/TSX files only)
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: TS_FILES,
  })),

  // Browser React + TypeScript application code (src/)
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // Node.js TypeScript files (server, Vite/Vitest/Playwright configs & tests)
  {
    files: [
      'server.ts',
      'vite.config.ts',
      'vitest.config.ts',
      'playwright.config.ts',
      'e2e/**/*.ts',
      'tests/unit/**/*.ts',
    ],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // Node.js ESM JavaScript config & test files
  {
    files: JS_FILES,
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // Disable stylistic ESLint rules that conflict with Prettier
  {
    ...eslintConfigPrettier,
    files: JS_TS_FILES,
  },
];
