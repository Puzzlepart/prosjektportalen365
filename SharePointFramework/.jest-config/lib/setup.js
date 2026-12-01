/**
 * Runs before each test file (Jest `setupFilesAfterEnv`).
 *
 * Adds the @testing-library/jest-dom matchers (`toBeInTheDocument`, `toHaveTextContent`, ...)
 * and polyfills the browser APIs that Fluent UI v8/v9 touch during render but jsdom does not
 * implement. Keep this list minimal and documented: every entry here is a difference between
 * the test environment and a real browser.
 */
require('@testing-library/jest-dom')

// SPFx replaces `DEBUG` with true or false when it builds a bundle; under Jest it is a plain
// global, and reading it undefined throws. Every bundle passes it to `startTelemetry`, so it is
// defined here as in a production build. A test that sets it itself keeps its own value.
if (typeof globalThis.DEBUG === 'undefined') globalThis.DEBUG = false

if (typeof window !== 'undefined') {
  // SharePoint pages expose the site theme on window.__themeState__; shared-library/src/util/theme.tsx
  // reads it at module load to derive the Fluent v9 brand ramp. Provide the default SharePoint
  // palette so importing the shared library does not throw. Tests that care about theming can
  // overwrite window.__themeState__.theme before importing.
  // The object must carry the fields @microsoft/load-themed-styles (Fluent v8's style loader)
  // initializes when it creates the state itself: it reuses an existing window.__themeState__ as is.
  if (!window.__themeState__) {
    window.__themeState__ = {
      lastStyleElement: undefined,
      registeredStyles: [],
      registeredThemableStyles: [],
      loadStyles: undefined,
      perf: { count: 0, duration: 0 },
      runState: { flushTimer: 0, mode: 0, buffer: [] },
      theme: {
        themePrimary: '#0078d4',
        themeDarkAlt: '#106ebe',
        themeDark: '#005a9e',
        themeDarker: '#004578',
        themeSecondary: '#2b88d8',
        themeTertiary: '#71afe5',
        themeLight: '#c7e0f4',
        themeLighter: '#deecf9',
        themeLighterAlt: '#eff6fc',
        neutralPrimary: '#323130',
        neutralSecondary: '#605e5c',
        neutralTertiary: '#a19f9d',
        neutralLight: '#edebe9',
        neutralLighter: '#f3f2f1',
        neutralLighterAlt: '#faf9f8',
        neutralDark: '#201f1e',
        black: '#000000',
        white: '#ffffff'
      }
    }
  }
  // Fluent UI v9 (useMediaQuery, Popover positioning) and Fluent v8 responsive mode.
  if (!window.matchMedia) {
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    })
  }
  // Fluent v9 overflow/positioning hooks observe element sizes.
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (!window.IntersectionObserver) {
    window.IntersectionObserver = class IntersectionObserver {
      constructor() {
        this.root = null
        this.rootMargin = ''
        this.thresholds = []
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  }
  if (!window.scrollTo) {
    window.scrollTo = () => undefined
  }
  // Fluent v8 reads this to decide whether the page is RTL.
  if (!document.documentElement.getAttribute('dir')) {
    document.documentElement.setAttribute('dir', 'ltr')
  }
  unboundSelectorCaches(document)
}

/**
 * Gives jsdom's selector engine (nwsapi) caches of compiled selectors without a size limit.
 *
 * nwsapi 2.2.27 keeps at most 1000 compiled selectors. Fluent UI v9's styles put more distinct
 * selectors than that in a test's document (1434 in the template catalog's tests), and jsdom runs
 * every one of them, in the same order, for each element whose style it computes: `getByRole`,
 * accessible names, `toBeVisible`. Past the limit each selector was dropped just before it was
 * needed again and compiled anew each time, as a new function that V8's coverage kept until the
 * test file ended. The template catalog's test file took 47 s and held 1.8 GB; with these caches,
 * 7 s and 0.3 GB. A test file's document is short-lived, so its caches need no limit.
 *
 * jsdom keeps its engines on the document's implementation object: one for `querySelector` and
 * `matches`, one that does not throw, for computed styles. Where jsdom or nwsapi has another
 * shape, nothing is changed, and a warning says so: look here after upgrading either.
 */
function unboundSelectorCaches(doc) {
  // jsdom makes the two engines on first use.
  doc.querySelector('html')
  window.getComputedStyle(doc.documentElement)
  const implSymbol = Object.getOwnPropertySymbols(doc).find(
    (symbol) => symbol.description === 'impl'
  )
  const impl = implSymbol ? doc[implSymbol] : undefined
  let unbounded = 0
  for (const engine of [impl?._nwsapi, impl?._nwsapiDontThrow]) {
    for (const name of ['matchLambdas', 'selectLambdas', 'matchResolvers', 'selectResolvers']) {
      const cache = engine?.[name]
      if (typeof cache?.get !== 'function' || typeof cache?.set !== 'function') continue
      const entries = new Map()
      Object.assign(cache, {
        get: (key) => entries.get(key),
        set: (key, value) => (entries.set(key, value), value),
        has: (key) => entries.has(key),
        clear: () => entries.clear(),
        size: () => entries.size
      })
      unbounded++
    }
  }
  if (unbounded === 0) {
    console.warn(
      'pp365-jest-config: no selector caches of jsdom were found to unbound (lib/setup.js)'
    )
  }
}
