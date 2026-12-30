declare const __DEV__: boolean | undefined

const warned = new Set<string>()

// `typeof`, because the root entry of core reaches this at import, and not
// every web bundler defines `__DEV__`.
function isDev(): boolean {
  return typeof __DEV__ !== 'undefined' && __DEV__
}

function warnMoved(name: string, from: string, to: string): void {
  const key = `${from}#${name}`
  if (warned.has(key)) return
  warned.add(key)
  console.warn(
    `[rootnative] \`${name}\` from \`${from}\` is deprecated. ` +
      `Import it from \`${to}\`. A later release removes the old name. ` +
      'Run `npx rootnative doctor` to list each old import, and the new one ' +
      'for your project.',
  )
}

/**
 * Returns an object that warns at its first read, for a name that has a new
 * home. A production build gets `target` itself.
 *
 * In development it's a copy with getters. The first read turns the copy into
 * plain data, so a spread, a clone or a comparison sees a normal object. Code
 * that only passes the object on reads no key, so it prints nothing.
 */
export function deprecatedObject<T extends object>(
  target: T,
  name: string,
  from: string,
  to: string,
): T {
  if (!isDev()) return target

  const copy = {} as T
  const keys = Object.keys(target) as (keyof T)[]
  const settle = () => {
    // A frozen copy can't change. Its getters stay, and they still work.
    if (Object.isFrozen(copy)) return
    for (const key of keys) {
      Object.defineProperty(copy, key, {
        value: target[key],
        enumerable: true,
        configurable: true,
        writable: true,
      })
    }
  }

  for (const key of keys) {
    Object.defineProperty(copy, key, {
      enumerable: true,
      configurable: true,
      get() {
        warnMoved(name, from, to)
        settle()
        return target[key]
      },
      set(value: T[typeof key]) {
        settle()
        Object.defineProperty(copy, key, { value })
      },
    })
  }
  return copy
}

/** Returns `fn` with a warning at its first call in development. */
export function deprecatedFunction<A extends unknown[], R>(
  fn: (...args: A) => R,
  name: string,
  from: string,
  to: string,
): (...args: A) => R {
  if (!isDev()) return fn
  return (...args) => {
    warnMoved(name, from, to)
    return fn(...args)
  }
}
