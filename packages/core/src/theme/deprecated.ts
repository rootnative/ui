import { deprecatedFunction, deprecatedObject } from '../internal/deprecated'
import * as material from '../material'

// The old home of the Material Design 3 names, for the root entry only. Each
// name needs a declaration of its own: the type bundler drops a tag on a
// re-export, such as `export { x } from`. Code in this repo imports from
// `../material`, so that it doesn't get the tag or the warning.

const FROM = '@rootnative/core'
const TO = '@rootnative/material3/theme'

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Colors = material.Colors

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Elevation = material.Elevation

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type ElevationLevel = material.ElevationLevel

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type MaterialTheme = material.MaterialTheme

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Motion = material.Motion

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type MotionSpring = material.MotionSpring

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type ShadowOffset = material.ShadowOffset

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Shape = material.Shape

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Spacing = material.Spacing

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type StateLayer = material.StateLayer

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type TopAppBarTokens = material.TopAppBarTokens

/** @deprecated Import it from `@rootnative/material3/theme`. */
export type Typography = material.Typography

/** @deprecated Import it from `@rootnative/material3/theme`. */
export const darkTheme = /* @__PURE__ */ deprecatedObject(
  material.darkTheme,
  'darkTheme',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/theme`. */
export const defaultTopAppBarTokens = /* @__PURE__ */ deprecatedObject(
  material.defaultTopAppBarTokens,
  'defaultTopAppBarTokens',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/theme`. */
export const lightTheme = /* @__PURE__ */ deprecatedObject(
  material.lightTheme,
  'lightTheme',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/theme`. */
export const applyRoundness = /* @__PURE__ */ deprecatedFunction(
  material.applyRoundness,
  'applyRoundness',
  FROM,
  TO,
)

/** @deprecated Import it from `@rootnative/material3/theme`. */
export const motionTransitions = /* @__PURE__ */ deprecatedFunction(
  material.motionTransitions,
  'motionTransitions',
  FROM,
  TO,
)
