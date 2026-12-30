const path = require('path')
const fs = require('fs')
const { getDefaultConfig } = require('expo/metro-config')
const { withRootNative } = require('@rootnative/web-expo/metro.cjs')

const config = getDefaultConfig(__dirname)
const workspaceRoot = path.resolve(__dirname, '..')
const stableEmptyModulePath = path.join(
  workspaceRoot,
  'node_modules',
  'metro-runtime',
  'src',
  'modules',
  'empty-module.js',
)

if (fs.existsSync(stableEmptyModulePath)) {
  config.resolver.emptyModulePath = stableEmptyModulePath
}

config.watchFolders = [workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
// Search only the two paths above. Without this, Metro also walks up from
// each importing file and can find a second copy of a singleton (react,
// react-native, reanimated) in a tree that is not hoisted, or in a hoisted
// tree where two workspace members pin different versions. `expo-doctor`
// reports this flag as a Metro config mismatch. That is expected.
config.resolver.disableHierarchicalLookup = true

// Resolve workspace @rootnative/* packages to source so they go through the
// example's Babel chain. Two reasons:
//  1. `react-native-worklets/plugin` (auto-applied by babel-preset-expo) needs
//     to process files that use Reanimated worklet hooks.
//  2. The published dists (built by tsup) use the esbuild `__require` shim for
//     dynamic CJS lookups, which Metro can't statically follow — so packages
//     like an icon font resolved via `__require` aren't bundled.
// `@rootnative/material3` isn't in the list: its dist only re-exports
// `@rootnative/components`, and that import then resolves to source here.
const WORKSPACE_PACKAGES = {
  '@rootnative/components': path.resolve(
    workspaceRoot,
    'packages/components/src',
  ),
  '@rootnative/utils': path.resolve(workspaceRoot, 'packages/utils/src'),
}
// Expo Router loads `@expo/ui` for `Stack.Toolbar` on Android when the
// package is installed: about 320 KB of Hermes bytecode. The example has the
// package only for the native module that the `dynamic-color` subpath reads,
// and it has no `Stack.Toolbar`. An error here makes Metro leave the import
// out, as when the package isn't installed.
const fromExpoRouter = /node_modules[\\/]expo-router[\\/]/
const previousResolveRequest = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    (moduleName === '@expo/ui' || moduleName.startsWith('@expo/ui/')) &&
    fromExpoRouter.test(context.originModulePath)
  ) {
    throw new Error('@expo/ui is left out of Expo Router on purpose.')
  }
  for (const [pkg, srcDir] of Object.entries(WORKSPACE_PACKAGES)) {
    if (moduleName !== pkg && !moduleName.startsWith(`${pkg}/`)) continue
    const rel = moduleName === pkg ? '' : moduleName.slice(pkg.length + 1)
    // Try `<rel>.{ts,tsx}` (direct file) before `<rel>/index.{ts,tsx}`. The
    // root entry (rel === '') skips the direct lookup since `src.ts` is never
    // the right answer.
    const candidates = []
    if (rel) {
      candidates.push(`${rel}.ts`, `${rel}.tsx`)
    }
    // `dynamic-color` has a native entry next to the one for the web. A plain
    // `index.ts` would win on a device too, and the hook would do nothing.
    if (platform !== 'web') {
      candidates.push(`${rel ? `${rel}/` : ''}index.native.ts`)
    }
    candidates.push(
      `${rel ? `${rel}/` : ''}index.ts`,
      `${rel ? `${rel}/` : ''}index.tsx`,
    )
    for (const candidate of candidates) {
      const full = path.join(srcDir, candidate)
      if (fs.existsSync(full)) {
        return { filePath: full, type: 'sourceFile' }
      }
    }
  }
  if (previousResolveRequest) {
    return previousResolveRequest(context, moduleName, platform)
  }
  return context.resolveRequest(context, moduleName, platform)
}

// On the web, send each `react-native` and react-native-web import to
// `@rootnative/web-expo`, so the example runs on the Root Native web runtime.
// react-native-web stays in the root tree for the web Jest projects, and this
// wrap keeps Metro away from it.
//
// `EXAMPLE_WEB_RUNTIME=react-native-web` skips the wrap, so Expo's default
// runtime serves the web. CI exports the example both ways for the browser
// tests, because the components must work on both runtimes.
module.exports =
  process.env.EXAMPLE_WEB_RUNTIME === 'react-native-web'
    ? config
    : withRootNative(config)
