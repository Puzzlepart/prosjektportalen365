/**
 * Runtime contract test for the cache refresh (`DefaultCachingRefresh`) against the REAL PnPjs 4
 * runtime.
 *
 * The refresh deletes the cached entry in a `pre` handler of its own, registered before PnPjs'
 * `Caching` reads the cache, and computes the key as `LocalCaching` does. That the handler runs
 * first, and that its key is the one `Caching` stores under, only the real request pipeline shows:
 * the Jest suite stubs @pnp/*. The archive's «Oppdater» and the phase change's archive step rely
 * on both, through plain reads and through the paged reads of `getAllItems`.
 */
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { spfi, DefaultHeaders, DefaultInit } from '@pnp/sp'
import '@pnp/sp/webs/index.js'
import '@pnp/sp/lists/index.js'
import '@pnp/sp/items/index.js'
import { DefaultParse } from '@pnp/queryable'
import { combine, isUrlAbsolute } from '@pnp/core'

const require = createRequire(import.meta.url)
const { DefaultCaching, DefaultCachingRefresh } = require('../../lib-commonjs/data/cache.js')
const { getAllItems } = require('../../lib-commonjs/data/getAllItems.js')

const WEB = 'https://tenant.sharepoint.com/sites/project'

/** The browser's local storage, which PnPjs' `local` store reads when it first stores a value. */
class MemoryStorage {
  constructor() {
    this.map = new Map()
  }
  get length() {
    return this.map.size
  }
  key(index) {
    return [...this.map.keys()][index] ?? null
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null
  }
  setItem(key, value) {
    this.map.set(key, String(value))
  }
  removeItem(key) {
    this.map.delete(key)
  }
  clear() {
    this.map.clear()
  }
}

// Node has no local storage without --localstorage-file, and PnPjs would fall back to a shim the
// test cannot see. PnPjs reads the global when a request first touches the cache, after this line.
const storage = new MemoryStorage()
Object.defineProperty(globalThis, 'localStorage', {
  value: storage,
  configurable: true,
  writable: true
})

beforeEach(() => storage.clear())

/** Emulates @pnp/sp's SPFx behaviour: relative request URLs get the web URL, ahead of the rest. */
function spfxLikeUrlResolution(instance) {
  instance.on.pre.prepend(async (url, init, result) => [
    isUrlAbsolute(url) ? url : combine(WEB, url),
    init,
    result
  ])
  return instance
}

/**
 * Replaces the network. Each answer carries how many times its URL has been sent (`v`), so a value
 * read from the cache can be told from one fetched again. Lists answer one row; the items answer
 * two pages, the second behind `odata.nextLink`.
 */
function countingTransport(seen) {
  const sends = new Map()
  return (instance) => {
    instance.on.send.replace(async (url) => {
      const key = url.toString()
      seen.push(key)
      const page = key.includes('skiptoken') ? 2 : 1
      const v = (sends.get(key) ?? 0) + 1
      sends.set(key, v)
      let body
      if (!key.includes('/items')) {
        body = { value: [{ Title: 'Dokumenter', v }] }
      } else if (page === 1) {
        const next = `${WEB}/_api/web/lists/getByTitle('Dokumenter')/items?%24skiptoken=Paged%3dTRUE%26p_ID%3d2&%24top=2&%24select=Id`
        body = {
          value: [
            { Id: 1, v },
            { Id: 2, v }
          ],
          'odata.nextLink': next
        }
      } else {
        body = { value: [{ Id: 3, v }] }
      }
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    })
    return instance
  }
}

/** The values stored by PnPjs' cache, keyed as stored. */
function cachedValues() {
  return [...storage.map.values()].map((raw) => JSON.parse(raw).value)
}

for (const [mode, root] of [
  ['SPFx, relative URLs resolved at request time', () => spfi().using(spfxLikeUrlResolution)],
  ['an absolute spfi(url)', () => spfi(WEB)]
]) {
  test(`a refresh reads past the cache and stores the fresh answer under the same key (${mode})`, async () => {
    const seen = []
    const sp = root().using(
      DefaultHeaders(),
      DefaultInit(),
      DefaultParse(),
      countingTransport(seen)
    )
    const lists = () => sp.web.lists.select('Title')

    assert.deepEqual(await lists().using(DefaultCaching)(), [{ Title: 'Dokumenter', v: 1 }])
    assert.deepEqual(await lists().using(DefaultCaching)(), [{ Title: 'Dokumenter', v: 1 }])
    assert.equal(seen.length, 1, 'precondition: the second read came from the cache')
    assert.equal(storage.length, 1)

    assert.deepEqual(await lists().using(DefaultCachingRefresh)(), [{ Title: 'Dokumenter', v: 2 }])
    assert.equal(
      seen.length,
      2,
      'the refresh went to the server although the entry had not expired'
    )
    assert.equal(
      storage.length,
      1,
      'the fresh answer took the cached entry’s key, not a key of its own'
    )
    assert.deepEqual(cachedValues(), [[{ Title: 'Dokumenter', v: 2 }]])

    assert.deepEqual(await lists().using(DefaultCaching)(), [{ Title: 'Dokumenter', v: 2 }])
    assert.equal(seen.length, 2, 'a later cached read sees the fresh answer')
  })

  test(`a refresh reads every page of a paged read again (${mode})`, async () => {
    const seen = []
    const sp = root().using(
      DefaultHeaders(),
      DefaultInit(),
      DefaultParse(),
      countingTransport(seen)
    )
    const items = () => sp.web.lists.getByTitle('Dokumenter').items.select('Id')

    assert.deepEqual(await getAllItems(items().using(DefaultCaching), 2), [
      { Id: 1, v: 1 },
      { Id: 2, v: 1 },
      { Id: 3, v: 1 }
    ])
    assert.equal(seen.length, 2, 'precondition: two pages')
    await getAllItems(items().using(DefaultCaching), 2)
    assert.equal(seen.length, 2, 'precondition: both pages came from the cache')

    assert.deepEqual(await getAllItems(items().using(DefaultCachingRefresh), 2), [
      { Id: 1, v: 2 },
      { Id: 2, v: 2 },
      { Id: 3, v: 2 }
    ])
    assert.equal(seen.length, 4, 'both pages went to the server')
    assert.equal(storage.length, 2, 'one entry per page, as before')

    assert.deepEqual(await getAllItems(items().using(DefaultCaching), 2), [
      { Id: 1, v: 2 },
      { Id: 2, v: 2 },
      { Id: 3, v: 2 }
    ])
    assert.equal(seen.length, 4)
  })
}

test('a refresh with nothing cached reads once and caches the answer', async () => {
  const seen = []
  const sp = spfi(WEB).using(
    DefaultHeaders(),
    DefaultInit(),
    DefaultParse(),
    countingTransport(seen)
  )
  assert.deepEqual(await sp.web.lists.select('Title').using(DefaultCachingRefresh)(), [
    { Title: 'Dokumenter', v: 1 }
  ])
  assert.deepEqual(await sp.web.lists.select('Title').using(DefaultCaching)(), [
    { Title: 'Dokumenter', v: 1 }
  ])
  assert.equal(seen.length, 1)
})
