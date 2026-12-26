import { defineConfig } from 'tsup'

export default defineConfig({
  // Two entries with the same exports. `index.native` is the target of the
  // `react-native` export condition: iOS and Android. `index` serves each
  // other bundler, and never loads `expo`.
  entry: ['src/index.ts', 'src/index.native.ts'],
  dts: { entry: 'src/index.ts' },
  format: 'esm',
  outDir: 'dist',
  clean: true,
})
