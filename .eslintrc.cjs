/* eslint-env node */
module.exports = {
  root: true,
  ignorePatterns: [
    '**/node_modules/**',
    'frontend/dist/**',
    'backend/dist/**',
    'backend/src/generated/**',
  ],
  env: {
    es2021: true,
  },
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint', 'react', 'react-hooks', 'eslint-comments', 'import'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:eslint-comments/recommended',
    'plugin:import/recommended',
    'plugin:import/typescript',
    'prettier',
  ],
  settings: {
    react: { version: 'detect' },
    'import/resolver': {
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx']
      },
      typescript: {
        project: [
          './frontend/tsconfig.json',
          './backend/tsconfig.json'
        ]
      }
    }
  },
  rules: {
    // General
    eqeqeq: ['error', 'smart'],
    'no-console': ['warn', { allow: ['warn', 'error'] }],

    // TypeScript
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }
    ],

    // Import order
    'import/order': [
      'warn',
      {
        groups: [
          'builtin',
          'external',
          'internal',
          ['parent', 'sibling', 'index']
        ],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true }
      }
    ],
  },
  overrides: [
    // Backend (Node)
    {
      files: ['backend/**/*.ts'],
      env: { node: true, browser: false },
      rules: {
        // Backend-specific rules here if needed
      }
    },
    // Frontend (React / Browser)
    {
      files: ['frontend/**/*.{ts,tsx,js,jsx}'],
      env: { browser: true, node: false },
      rules: {
        'react/react-in-jsx-scope': 'off' // Vite/TSX không cần import React
      }
    }
  ]
};
