// Internal, as `../index.ts` is. It's an entry of its own, because every
// component reaches `../index.ts`, and Metro would then put the color engine
// into each app.
export { createMaterialTheme } from '../../theme/createMaterialTheme'
