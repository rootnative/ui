import { deprecatedFunction } from '../internal/deprecated'
import * as material from '../material/create-theme'

/** @deprecated Import it from `@rootnative/material3/create-theme`. */
export const createMaterialTheme = /* @__PURE__ */ deprecatedFunction(
  material.createMaterialTheme,
  'createMaterialTheme',
  '@rootnative/core/create-theme',
  '@rootnative/material3/create-theme',
)
