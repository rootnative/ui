<!-- Absolute URL: npm does not resolve repository-relative image paths. -->
<img src="https://raw.githubusercontent.com/rootnative/ui/main/assets/brand/rootnative-mark.png" alt="" width="88" height="88" />

# @rootnative/dynamic-color

> **Deprecated.** Use `@rootnative/material3/dynamic-color`. This package still works, and a later release removes it.

Material You dynamic color for [Root Native UI](https://github.com/rootnative/ui). On Android 12 and later, your themes get the system color palette. The code is now a part of `@rootnative/material3`, next to the components and the themes.

## Move to the new import

1. Install the new package, and remove this one. Keep `@expo/ui`.

```bash
npm install @rootnative/material3 @rootnative/components
npm uninstall @rootnative/dynamic-color
```

2. Change the import. The names and their results are the same.

```diff
- import { useDynamicTheme } from '@rootnative/dynamic-color'
+ import { useDynamicTheme } from '@rootnative/material3/dynamic-color'
```

`npx rootnative doctor` lists each old import in your project.

## Docs

Full guide: https://rootnative.org/ui/theming#dynamic-color

LLM-optimized reference: https://rootnative.org/ui/llms-full.txt. Or read `node_modules/@rootnative/dynamic-color/llms.txt` for the exact installed version.

## License

MIT
