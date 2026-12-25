declare const __DEV__: boolean

const warned = new Set<string>()

/** Logs `message` in development, at most one time for each `key`. */
export function warnOnce(key: string, message: string): void {
  if (!__DEV__ || warned.has(key)) return
  warned.add(key)
  console.error(message)
}
