import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/static-export/index.ts', 'src/portal/index.ts'],
  dts: true,
  format: 'esm',
  // Without it, each entry above gets its own copy of the contexts that it
  // reaches, and a provider and its reader never meet. ESM splits by default;
  // `pnpm run check:singletons` guards it.
  splitting: true,
  outDir: 'dist',
  clean: true,
})
