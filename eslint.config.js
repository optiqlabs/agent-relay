import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/node_modules/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        project: [
          'packages/*/tsconfig.json',
          'apps/backend/tsconfig.test.json',
          'apps/frontend/tsconfig.json',
          '.railway/tsconfig.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
);
