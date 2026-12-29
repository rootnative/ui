import { createServer, type RequestListener, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectOk, request } from '../lib/request'

/**
 * A server that didn't answer kept the CLI waiting for five minutes, and with
 * no network the user read only "fetch failed". These run the real `fetch`,
 * because the shape of its errors is what `request` has to read.
 */
let server: Server
let url: string

const text = (response: Response) => expectOk(response).text()

/** Starts a server on a free port. `url` points to it. */
async function serve(listener: RequestListener) {
  server = createServer(listener)
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/index.json`
}

async function close() {
  server.closeAllConnections()
  await new Promise((done) => server.close(done))
}

/** The time limit that the code under test asks for, in milliseconds. */
let limits: number[]

beforeEach(() => {
  limits = []
  const timeout = AbortSignal.timeout.bind(AbortSignal)
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
    limits.push(ms)
    return timeout(200)
  })
})

afterEach(async () => {
  vi.restoreAllMocks()
  if (server.listening) await close()
})

describe('request', () => {
  it('gives what the reader takes from the response', async () => {
    await serve((_, response) => response.end('button'))

    await expect(request(url, text)).resolves.toBe('button')
    expect(limits).toEqual([30_000])
  })

  it('sends the headers', async () => {
    await serve((incoming, response) => response.end(incoming.headers.accept))

    await expect(
      request(url, text, { headers: { accept: 'text/x-test' } }),
    ).resolves.toBe('text/x-test')
  })

  it('stops when the server never answers', async () => {
    await serve(() => {})

    await expect(request(url, text)).rejects.toThrow(
      `Failed to fetch ${url}: it took more than 30 seconds. Check your internet connection`,
    )
  })

  it('stops when the server stops halfway', async () => {
    await serve((_, response) => {
      response.writeHead(200, { 'content-length': '100' })
      response.write('half')
    })

    await expect(request(url, text)).rejects.toThrow(
      `Failed to fetch ${url}: it took more than 30 seconds.`,
    )
  })

  it('gives the reason when nothing answers at the address', async () => {
    await serve(() => {})
    await close()

    await expect(request(url, text)).rejects.toThrow(
      /^Failed to fetch http:.*index\.json: connect ECONNREFUSED .*\. Check your internet connection/,
    )
  })

  it('gives the code when the reason has no message', async () => {
    await serve(() => {})
    const refused = Object.assign(new AggregateError([]), { code: 'ETIMEDOUT' })
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed', { cause: refused })
    })

    try {
      await expect(request(url, text)).rejects.toThrow(
        `Failed to fetch ${url}: ETIMEDOUT. Check your internet connection`,
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('gives the status, and no advice about the connection', async () => {
    await serve((_, response) => response.writeHead(404).end())

    await expect(request(url, text)).rejects.toThrow(
      new Error(`Failed to fetch ${url}: 404 Not Found`),
    )
  })

  it('names the URL when a login page comes in place of JSON', async () => {
    await serve((_, response) => response.end('<html>Sign in</html>'))

    await expect(request(url, (response) => response.json())).rejects.toThrow(
      `Failed to fetch ${url}: Unexpected token`,
    )
  })
})
