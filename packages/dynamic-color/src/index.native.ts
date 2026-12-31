import { deprecatedFunction } from '../../core/src/internal/deprecated'
import * as current from '../../material3/src/dynamic-color/index.native'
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
