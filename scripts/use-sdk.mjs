#!/usr/bin/env node
/**
 * Move the dev pins of the workspace to the runtime of one Expo SDK.
 *
 * The peer ranges accept more than one SDK, but one install holds one
 * runtime. The lockfile holds the runtime that the packages develop against.
 * CI runs this script to check the other one: it rewrites the pins, installs
 * with no frozen lockfile, and runs the type check and the tests.
 *
 * It changes `dependencies` and `devDependencies` of the example and the
 * packages, and the `pnpm.overrides` of the root. A peer range and a
 * `workspace:` version stay as they are. The templates aren't workspace
 * members, so they stay too. Don't commit its result, except to move the
 * development runtime on purpose.
 *
 * `react-native-web` has no pin here on purpose. The `web` Jest project runs
 * on 0.21 in both runtimes: 0.22, the version of Expo SDK 59, is ESM only,
 * and the `web` project has no transform rule for it yet.
 *
 * Usage: node scripts/use-sdk.mjs <sdk>
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// The versions that each Expo SDK bundles, for the packages that this
// workspace pins. Add a column for a new SDK from the
// `bundledNativeModules.json` file of its `expo` package.
const PINS = {
  57: {
    '@expo/metro-runtime': '~57.0.19',
    '@expo/ui': '~57.0.26',
    '@react-native/babel-preset': '^0.86.3',
    '@react-native/jest-preset': '^0.86.3',
    // Not from Expo: the first inertia version that accepts SDK 57.
    '@rootnative/inertia': '0.1.3',
    '@types/react': '~19.2.2',
    expo: '~57.0.34',
    'expo-constants': '~57.0.25',
    'expo-font': '~57.0.4',
    'expo-image': '~57.0.5',
    'expo-linking': '~57.0.14',
    'expo-router': '~57.0.32',
    'expo-splash-screen': '~57.0.12',
    'expo-status-bar': '~57.0.1',
    'expo-updates': '~57.0.29',
    react: '19.2.3',
    'react-dom': '19.2.3',
    'react-native': '0.86.3',
    'react-native-reanimated': '4.5.1',
    'react-native-safe-area-context': '~5.7.0',
    'react-native-screens': '~4.26.0',
    'react-native-svg': '15.15.4',
    'react-native-worklets': '0.10.1',
    // Not from Expo: the test renderer must match `react` exactly.
    'react-test-renderer': '19.2.3',
  },
  58: {
    '@expo/metro-runtime': '~58.0.19',
    '@expo/ui': '~58.1.1',
    '@react-native/babel-preset': '^0.88.2',
    '@react-native/jest-preset': '^0.88.2',
    expo: '~58.1.2',
    'expo-constants': '~58.0.16',
    'expo-font': '~58.0.12',
    'expo-image': '~58.0.19',
    'expo-linking': '~58.0.17',
    'expo-router': '~58.0.35',
    'expo-splash-screen': '~58.0.15',
    'expo-status-bar': '~58.0.6',
    'expo-updates': '~58.0.23',
    'react-native': '0.88.2',
    'react-native-reanimated': '4.7.1',
    'react-native-svg': '15.16.0',
    'react-native-worklets': '0.13.0',
  },
  59: {
    '@expo/metro-runtime': '~59.0.3',
    '@expo/ui': '~59.0.3',
    '@react-native/babel-preset': '^0.89.1',
    '@react-native/jest-preset': '^0.89.1',
    expo: '~59.0.3',
    'expo-constants': '~59.0.0',
    'expo-font': '~59.0.1',
    'expo-image': '~59.0.2',
    'expo-linking': '~59.0.0',
    'expo-router': '~59.0.3',
    'expo-splash-screen': '~59.0.2',
    'expo-status-bar': '~59.0.0',
    'expo-updates': '~59.0.0',
    'react-native': '0.89.1',
    'react-native-reanimated': '4.8.1',
    'react-native-svg': '15.16.2',
    'react-native-worklets': '0.14.1',
  },
}

const sdk = process.argv[2]
const pins = PINS[sdk]
if (!pins) {
  console.error(`usage: use-sdk.mjs <${Object.keys(PINS).join('|')}>`)
  process.exit(1)
}

const root = join(import.meta.dirname, '..')
const manifests = [
  'example/package.json',
  ...readdirSync(join(root, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packages/${entry.name}/package.json`),
]

let changed = 0
for (const file of manifests) {
  const path = join(root, file)
  const manifest = JSON.parse(readFileSync(path, 'utf8'))
  for (const section of ['dependencies', 'devDependencies']) {
    for (const [name, current] of Object.entries(manifest[section] ?? {})) {
      const next = pins[name]
      if (!next || current === next || current.startsWith('workspace:')) {
        continue
      }
      manifest[section][name] = next
      changed += 1
      console.log(`${file}: ${name} ${current} -> ${next}`)
    }
  }
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`)
}
// A pnpm override wins over each manifest, so an old override keeps the old
// version in the whole tree.
const rootPath = join(root, 'package.json')
const rootManifest = JSON.parse(readFileSync(rootPath, 'utf8'))
const overrides = rootManifest.pnpm?.overrides ?? {}
for (const [name, current] of Object.entries(overrides)) {
  const next = pins[name]
  if (!next || current === next) continue
  overrides[name] = next
  changed += 1
  console.log(`package.json: override ${name} ${current} -> ${next}`)
}
writeFileSync(rootPath, `${JSON.stringify(rootManifest, null, 2)}\n`)

console.log(`SDK ${sdk}: ${changed} pin(s) changed.`)
