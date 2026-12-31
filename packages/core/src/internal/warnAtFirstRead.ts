declare const __DEV__: boolean | undefined

// `typeof`, because the root entry of core reaches this at import, and not
// every web bundler defines `__DEV__`.
export function isDev(): boolean {
  return typeof __DEV__ !== 'undefined' && __DEV__
}

/**
 * Returns a copy of `target` with getters. The first read calls `warn` and
 * turns the copy into plain data, so a spread, a clone or a comparison sees a
 * normal object. Code that only passes the object on reads no key, so `warn`
 * doesn't run.
 */
export function warnAtFirstRead<T extends object>(
  target: T,
  warn: () => void,
): T {
  const copy = {} as T
  let isRead = false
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
        if (!isRead) warn()
        isRead = true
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
