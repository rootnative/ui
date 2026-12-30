// The source is in `packages/components/src/dynamic-color`, because the
// `dynamic-color` subpath of `@rootnative/components` has the same exports.
// This package bundles that source, so an app needs only this package.
export {
  getSystemColors,
  isDynamicColorAvailable,
  useDynamicTheme,
} from '../../components/src/dynamic-color'
export type {
  SystemColorPair,
  SystemColors,
} from '../../components/src/dynamic-color'
