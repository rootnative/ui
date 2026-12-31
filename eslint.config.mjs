import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactPlugin from 'eslint-plugin-react'
import reactHooksPlugin from 'eslint-plugin-react-hooks'
import reactNativePlugin from 'eslint-plugin-react-native'
import prettierConfig from 'eslint-config-prettier'
import importPlugin from 'eslint-plugin-import'

// `packages/core/src/theme/deprecated.ts` declares them.
const DEPRECATED_CORE_NAMES = [
  'Colors',
  'Elevation',
  'ElevationLevel',
  'MaterialTheme',
  'Motion',
  'MotionSpring',
  'ShadowOffset',
  'Shape',
  'Spacing',
  'StateLayer',
  'TopAppBarTokens',
  'Typography',
  'applyRoundness',
  'darkTheme',
  'defaultTopAppBarTokens',
  'lightTheme',
  'motionTransitions',
]

export default [
  {
    ignores: [
      '**/*.js',
      '**/*.cjs',
      '**/*.mjs',
      // CI and the releases run these scripts, so lint reads them.
      '!scripts/*.mjs',
      '!docs/scripts/*.mjs',
      '!example/scripts/*.mjs',
      '!example/e2e/*.mjs',
      '!packages/material3/build.mjs',
      'node_modules/**',
      '**/node_modules/**',
      'dist/**',
      '**/dist/**',
      '.expo/**',
      '**/.expo/**',
      'build/**',
      '**/build/**',
      '.turbo/**',
      '**/.turbo/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    ...eslint.configs.recommended,
  },
  {
    files: ['**/*.mjs'],
    ...eslint.configs.recommended,
    languageOptions: {
      // The parser of ESLint 8 can't read `import … with { type: 'json' }`.
      parser: tseslint.parser,
      globals: {
        Buffer: 'readonly',
        console: 'readonly',
        fetch: 'readonly',
        process: 'readonly',
        setTimeout: 'readonly',
        URL: 'readonly',
      },
    },
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ['**/*.{ts,tsx}'],
  })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      'react-native': reactNativePlugin,
      import: importPlugin,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // React
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      // `react-hooks/immutability` comes from the React Compiler, which treats
      // every value a hook returns as frozen. A Reanimated `SharedValue` —
      // what `useSharedValue` and inertia's `useMotionValue` return — is
      // mutated through `.value`, and that write IS the type's entire API. It
      // never triggers a render, so the hazard the rule describes cannot
      // happen. No refactor satisfies the rule; the write is the operation.
      // Off org-wide for that reason: `ui`, `inertia`, `impulse` and
      // `rootnative` all disable exactly this one rule, and nothing else from
      // the React Compiler set.
      'react-hooks/immutability': 'off',
      'react/prop-types': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/self-closing-comp': 'warn',
      'react/jsx-no-duplicate-props': ['warn', { ignoreCase: true }],
      // `pointerEvents` belongs in `style`, never as a prop. react-native-web
      // deprecated the prop form and warns once per process, so one component
      // using it prints `props.pointerEvents is deprecated` in the console of
      // every app that renders it. React Native has read the key from `style`
      // since 0.71, and react-native-web's own implementation translated the
      // prop into exactly that style — so the two are equivalent and only the
      // prop spelling is noisy.
      //
      // A lint rule rather than a test: the warning is `warnOnce`-guarded, so
      // only the first offender in a process is ever observable and a
      // per-component test passes for everyone after it. Use the shared table
      // in `packages/components/src/internal/pointerEvents.ts`, appended last
      // in the style array — that is where the prop used to land.
      'react/forbid-component-props': [
        'error',
        {
          forbid: [
            {
              propName: 'pointerEvents',
              message:
                'Put pointerEvents in `style`, not in a prop — react-native-web deprecated the prop form. Use the table in internal/pointerEvents.ts, last in the style array.',
            },
          ],
        },
      ],
      // No dependency list on a Reanimated worklet hook. Reanimated 4.7
      // ignores the list on native and logs "Dependencies should only be used
      // on the web" in development, so the consumer sees a warning that points
      // at no code of their own. Reanimated builds the list from the worklet
      // closures on every platform. A lint rule for the same reason as
      // `pointerEvents`: the warning is `warnOnce`-guarded.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.name=/^use(AnimatedStyle|AnimatedProps|DerivedValue)$/][arguments.length>1], CallExpression[callee.name='useAnimatedReaction'][arguments.length>2]",
          message:
            'Do not pass a dependency list to a Reanimated worklet hook. Reanimated 4.7 ignores it on native and warns in development.',
        },
      ],

      // React Native
      'react-native/no-raw-text': 'off',
      'react-native/no-inline-styles': 'error',
      'react-native/no-unused-styles': 'warn',
      'react-native/no-color-literals': 'warn',
      'react-native/no-single-element-style-arrays': 'warn',

      // TypeScript
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports' },
      ],

      // Import ordering
      'import/order': [
        'warn',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'index',
          ],
          'newlines-between': 'never',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-duplicates': 'warn',
    },
  },
  {
    // A worklet isn't hoisted, so a helper below its caller is `undefined` on
    // Hermes and throws at import on web. Jest can't see it: the mock calls a
    // worklet as a plain function. The CLI runs in Node and has no worklets.
    files: ['packages/*/src/**/*.{ts,tsx}'],
    ignores: ['packages/cli/**', '**/__tests__/**'],
    rules: {
      '@typescript-eslint/no-use-before-define': 'error',
    },
  },
  // Relax rules for test files — inline styles and color literals are fine in tests
  {
    files: ['**/__tests__/**', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: {
      'react-native/no-inline-styles': 'off',
      'react-native/no-color-literals': 'off',
    },
  },
  {
    // A component reads the theme through `useMaterialTheme`. `useTheme`
    // casts any theme to the MD3 type, so a component that got a theme of
    // another design system threw on the first token it read. The MD3 names
    // in the root of core are deprecated, and an app would see the warning.
    files: ['packages/components/src/**/*.{ts,tsx}'],
    ignores: [
      '**/__tests__/**',
      'packages/components/src/internal/useMaterialTheme.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@rootnative/core',
              importNames: ['useTheme', ...DEPRECATED_CORE_NAMES],
              message:
                'For useTheme, use useMaterialTheme from internal/useMaterialTheme. It completes a theme that is not an MD3 theme. For an MD3 theme or type, import from @rootnative/core/material.',
            },
            {
              name: '@rootnative/core/create-theme',
              message:
                'Import it from @rootnative/core/material/create-theme. The old entry prints a deprecation warning.',
            },
            {
              name: '@rootnative/core/portal',
              message:
                'Import it from @rootnative/core. Expo Snack packs a private copy of core for a subpath, and the contexts in it never meet the ones of the app.',
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
  {
    // React Compiler rules off in tests. A test harness deliberately does the
    // things they forbid — assigning a hook's result to a module-level `let`
    // so the test body can reach it, rendering a component just to grab its
    // API. None of that ships, and rewriting it to satisfy the compiler makes
    // the tests harder to read for no runtime benefit.
    files: [
      '**/__tests__/**/*.{ts,tsx}',
      '**/*.test.{ts,tsx}',
      '**/*.test-d.{ts,tsx}',
    ],
    rules: {
      'react-hooks/globals': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/static-components': 'off',
    },
  },
]
