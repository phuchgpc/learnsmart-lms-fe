import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'public/mockServiceWorker.js',
      'src/lib/api/schema.d.ts',
      'src/themes/**/learnsmart.*',
      'src/astryx-themes.ts',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', {allowConstantExport: true}],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
      ],
      // Icons come from lucide-react only (rendered via AppIcon); emoji are not icons.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXText[value=/\\p{Extended_Pictographic}/u]',
          message: 'Do not use emoji as icons — use a lucide-react icon via <AppIcon>.',
        },
        // Inline styles are discouraged — use Tailwind classes or Astryx props.
        // When a value is truly dynamic, disable this line with a reason.
        {
          selector: "JSXAttribute[name.name='style']",
          message: 'Avoid inline style — use Tailwind classes or Astryx component props.',
        },
      ],
    },
  },
);
