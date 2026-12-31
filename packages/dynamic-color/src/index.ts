// The source is in `packages/components/src/dynamic-color`, because the
// `dynamic-color` subpath of `@rootnative/components` has the same exports.
// This package bundles that source, so an app needs only this package. Each
// name needs a declaration of its own: the type bundler drops a tag on a
// re-export.
import * as current from '../../components/src/dynamic-color'
import { deprecatedFunction } from '../../core/src/internal/deprecated'
import { FROM, TO } from './names'

/** @deprecated Import it from `@rootnative/material3/dynamic-color`. */
export const getSystemColors = /* @__PURE__ */ deprecatedFunction(
  current.getSystemColors,
  'getSystemColors',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/dynamic-color`. */
export const isDynamicColorAvailable = /* @__PURE__ */ deprecatedFunction(
  current.isDynamicColorAvailable,
  'isDynamicColorAvailable',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/dynamic-color`. */
export const useDynamicTheme = /* @__PURE__ */ deprecatedFunction(
  current.useDynamicTheme,
  'useDynamicTheme',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/dynamic-color`. */
export type SystemColorPair = current.SystemColorPair

/** @deprecated Import it from `@rootnative/material3/dynamic-color`. */
export type SystemColors = current.SystemColors
