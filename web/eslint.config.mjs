import checkFile from 'eslint-plugin-check-file';
import reactHooks from 'eslint-plugin-react-hooks';

import { bannedRules, createConfig } from '@cteic/eslint-config';

const enumBan = bannedRules['no-restricted-syntax'].slice(1);

export default [
  ...createConfig({ tsconfigRootDir: import.meta.dirname }),
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'check-file': checkFile },
    rules: {
      // Numbers in template strings are safe and common here, so allow them on top of foundry's preset.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // Top-level functions and components are declarations; arrow functions are for callbacks.
      'no-restricted-syntax': [
        'error',
        ...enumBan,
        {
          selector: 'Program > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
          message: 'Use a function declaration for top-level functions.',
        },
        {
          selector:
            'ExportNamedDeclaration > VariableDeclaration > VariableDeclarator > ArrowFunctionExpression',
          message: 'Use a function declaration for top-level functions.',
        },
      ],
      'check-file/filename-naming-convention': [
        'error',
        { '**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  {
    files: ['*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'writable',
        __dirname: 'readonly',
        process: 'readonly',
      },
    },
  },
];
