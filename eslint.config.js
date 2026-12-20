import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-panel', 'venv', 'node_modules', 'arsiv']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // `motion` yalnızca <motion.div> gibi JSX üye ifadelerinde kullanılır
      'no-unused-vars': ['error', { varsIgnorePattern: '^([A-Z_]|motion$)' }],
    },
  },
  {
    // Node.js tarafı: Express sunucusu, Vercel fonksiyonları ve betikler
    files: ['server/**/*.js', 'api/**/*.js', 'scripts/**/*.js', '*.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
])
