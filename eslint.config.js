import tsParser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';

// Configuração "flat" do ESLint 9+ (substitui o antigo .eslintrc.cjs, que o ESLint 10 não lê mais).
export default [
  { ignores: ['dist'] },
  {
    // O código tem eslint-disable de regras que não estão ativas (react-hooks/exhaustive-deps);
    // o ESLint 8 não avisava sobre isso e o lint roda com --max-warnings 0
    linterOptions: { reportUnusedDisableDirectives: 'off' },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      // Hooks called conditionally / after an early return crash React at runtime
      'react-hooks/rules-of-hooks': 'error',
    },
  },
];
