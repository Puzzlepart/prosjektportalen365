import { browserOf, operatingSystemOf, readTelemetryEnvironment, viewportOf } from './environment'

/** User agents as the browsers send them. */
const AGENTS = {
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  edgeAndroid:
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 EdgA/130.0.0.0',
  chrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  firefox: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  safari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  safariIpad:
    'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  opera:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0',
  chromeOs:
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  future: 'Mozilla/5.0 (Windows NT 10.0) Chrome/1000.0.0.0',
  unknown: 'curl/8.7.1'
}

/**
 * The browser as a report describes it (level 4): coarse enumerations and bounded numbers, read
 * only when a report is built.
 */
describe('the environment of a report', () => {
  it.each([
    ['edge', 'edge', 131, 'windows'],
    ['edgeAndroid', 'edge', 130, 'android'],
    ['chrome', 'chrome', 131, 'macos'],
    ['chromeIos', 'chrome', 131, 'ios'],
    ['firefox', 'firefox', 133, 'linux'],
    ['safari', 'safari', 18, 'macos'],
    ['safariIpad', 'safari', 17, 'ios'],
    ['opera', 'other', 0, 'windows'],
    ['chromeOs', 'chrome', 131, 'linux'],
    ['future', 'chrome', 0, 'windows'],
    ['unknown', 'other', 0, 'other']
  ])('reads %s as %s %i on %s', (agent, browser, browserMajor, os) => {
    const userAgent = AGENTS[agent as keyof typeof AGENTS]
    expect(browserOf(userAgent)).toEqual({ browser, browserMajor })
    expect(operatingSystemOf(userAgent)).toBe(os)
  })

  it.each([
    [0, 'small'],
    [639, 'small'],
    [640, 'medium'],
    [1023, 'medium'],
    [1024, 'large'],
    [3840, 'large'],
    [NaN, 'small'],
    ['1280', 'small']
  ])('gives a window %p wide the class %s', (width, viewport) => {
    expect(viewportOf(width)).toBe(viewport)
  })

  describe('read from the browser', () => {
    const innerWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')

    beforeEach(() => {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: AGENTS.safari })
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
    })

    afterEach(() => {
      delete (navigator as any).userAgent
      if (innerWidth) Object.defineProperty(window, 'innerWidth', innerWidth)
      else delete (window as any).innerWidth
      jest.restoreAllMocks()
    })

    it("gives the browser, its system, the window's class and the offset from UTC", () => {
      jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300)
      expect(readTelemetryEnvironment(Date.UTC(2026, 11, 1))).toEqual({
        browser: 'safari',
        browserMajor: 18,
        os: 'macos',
        viewport: 'medium',
        tz: -300
      })
    })

    it('is left out where the offset is not one a time zone can have', () => {
      jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-900)
      expect(readTelemetryEnvironment(Date.now())).toBeUndefined()
    })

    it('reads nothing when the legal check leaves it out', () => {
      const reads: string[] = []
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        get: () => {
          reads.push('userAgent')
          return AGENTS.edge
        }
      })
      jest.isolateModules(() => {
        jest.doMock('./contract', () => ({
          ...jest.requireActual('./contract'),
          TELEMETRY_REPORT_ENVIRONMENT_ENABLED: false
        }))
        const environment = jest.requireActual<typeof import('./environment')>('./environment')
        expect(environment.readTelemetryEnvironment(Date.now())).toBeUndefined()
      })
      expect(reads).toEqual([])
    })
  })
})
