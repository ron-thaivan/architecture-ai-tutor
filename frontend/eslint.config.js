import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-preview']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // Each context exports its provider and its hook from one file. Editing one of these
    // files reloads the page in development instead of hot-swapping it, which is fine.
    files: ['src/context/*.tsx', 'src/i18n/LocaleContext.tsx', 'src/TextbookSectionNote.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
])
