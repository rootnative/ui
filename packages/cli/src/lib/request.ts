/** The longest time for one download. A normal one ends in about a second. */
export const TIMEOUT_SECONDS = 30

const CONNECTION_HINT = 'Check your internet connection, and run it again.'

/**
 * Fetches `url`, and gives what `read` takes from the response.
 *
 * `read` gets the response inside the time limit, because a server can also
 * stop in the middle of the body. Each error names the URL: `fetch` alone says
 * only "fetch failed", and it waits five minutes for a server with no answer.
 */
export async function request<T>(
  url: string,
  read: (response: Response) => T | Promise<T>,
  init?: RequestInit,
): Promise<T> {
  try {
    const signal = AbortSignal.timeout(TIMEOUT_SECONDS * 1000)
    return await read(await fetch(url, { ...init, signal }))
  } catch (error) {
    throw new Error(`Failed to fetch ${url}: ${describe(error)}`, {
      cause: error,
    })
  }
}

/** Throws on a status such as 404. `request` adds the URL to the error. */
export function expectOk(response: Response): Response {
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`)
  }
  return response
}

function describe(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  if (error.name === 'TimeoutError') {
    return `it took more than ${TIMEOUT_SECONDS} seconds. ${CONNECTION_HINT}`
  }
  // `fetch` puts the reason of a network error in `cause`. That error has a
  // code but no message when each address of the host refused the connection.
  if (error.cause instanceof Error) {
    const { message, code } = error.cause as NodeJS.ErrnoException
    return `${message || code || error.message}. ${CONNECTION_HINT}`
  }
  return error.message
}
