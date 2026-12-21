import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-config-prettier';
import js from '@eslint/js';

const defaultRules = {
  'object-curly-spacing': ['error', 'always'],
  'semi': ['error', 'always'],
  'template-curly-spacing': ['error', 'never'],
  'eol-last': ['error', 'always'],
  'no-multiple-empty-lines': ['error', { max: 1 }],
  'spaced-comment': ['error', 'always'],
  'no-trailing-spaces': 'error',
  'padding-line-between-statements': ['error', { blankLine: 'always', prev: 'if', next: '*' }, { blankLine: 'always', prev: 'function', next: '*' }],
  'no-eval': 'error',
  'quotes': 'off',
  'indent': 'off'
};

export default [
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json'
      }
    },
    plugins: {
      '@typescript-eslint': tsPlugin
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...prettier.rules,
      ...defaultRules,

      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn'
    }
  },
  {
    files: ['**/*.js', '**/*.jsx'],
    languageOptions: {
      sourceType: 'module'
    },
    rules: {
      ...js.configs.recommended.rules,
      ...prettier.rules,
      ...defaultRules
    }
  },
  {
    ignores: ['node_modules', 'generated']
  }
];
