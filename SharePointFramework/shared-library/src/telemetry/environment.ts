import {
  ITelemetryReportEnvironment,
  TELEMETRY_REPORT_ENVIRONMENT_ENABLED,
  TELEMETRY_REPORT_FIELDS,
  TELEMETRY_VIEWPORT_BOUNDS,
  TELEMETRY_VIEWPORTS,
  TelemetryBrowser,
  TelemetryOperatingSystem,
  TelemetryViewport
} from './contract'
import { inFieldOrder, telemetryOffset } from './validate'

/** The highest major version a report gives: a higher number is no version, and counts as 0. */
const MAX_BROWSER_MAJOR = 999

/**
 * The browser families by the token their user agent carries, in the order they are tried: Edge
 * and Opera name Chrome too, and Chrome names Safari. Opera and Samsung's browser are `other`.
 */
const BROWSER_TOKENS: Array<[TelemetryBrowser, RegExp]> = [
  ['edge', /\bEdg(?:e|A|iOS)?\/(\d+)/],
  ['other', /\b(?:OPR|SamsungBrowser)\/(\d+)/],
  ['firefox', /\b(?:Firefox|FxiOS)\/(\d+)/],
  ['chrome', /\b(?:Chrome|CriOS)\/(\d+)/],
  ['safari', /\bVersion\/(\d+)[^\s]*(?:\s+Mobile\/\S+)?\s+Safari\//]
]

/**
 * The operating system families by their token, in the order they are tried: Android names
 * Linux, and iOS names Mac OS X. ChromeOS counts as Linux.
 */
const OPERATING_SYSTEM_TOKENS: Array<[TelemetryOperatingSystem, RegExp]> = [
  ['windows', /\bWindows\b/],
  ['ios', /\b(?:iPhone|iPad|iPod)\b/],
  ['android', /\bAndroid\b/],
  ['macos', /\b(?:Mac OS X|Macintosh)\b/],
  ['linux', /\b(?:Linux|CrOS|X11)\b/]
]

/**
 * The browser's family and major version, from its user agent. A browser the families do not
 * name is `other` with major version 0.
 *
 * @param agent The user agent
 */
export function browserOf(
  agent: string
): Pick<ITelemetryReportEnvironment, 'browser' | 'browserMajor'> {
  for (const [browser, token] of BROWSER_TOKENS) {
    const match = token.exec(agent)
    if (!match) continue
    if (browser === 'other') break
    const major = parseInt(match[1], 10)
    return { browser, browserMajor: major <= MAX_BROWSER_MAJOR ? major : 0 }
  }
  return { browser: 'other', browserMajor: 0 }
}

/**
 * The operating system's family, from the user agent.
 *
 * @param agent The user agent
 */
export function operatingSystemOf(agent: string): TelemetryOperatingSystem {
  const known = OPERATING_SYSTEM_TOKENS.filter(([, token]) => token.test(agent))[0]
  return known ? known[0] : 'other'
}

/**
 * The window's size class, by its width in pixels: the last class whose lower bound the width
 * reaches. A width that is no number is the smallest class.
 *
 * @param width The window's inner width
 */
export function viewportOf(width: unknown): TelemetryViewport {
  let viewport: TelemetryViewport = TELEMETRY_VIEWPORTS[0]
  if (typeof width !== 'number' || !isFinite(width)) return viewport
  TELEMETRY_VIEWPORT_BOUNDS.forEach((lowerBound, index) => {
    if (width >= lowerBound) viewport = TELEMETRY_VIEWPORTS[index]
  })
  return viewport
}

/**
 * The browser as a report describes it (`env`, level 4): its family and major version, the
 * operating system's family, the window's size class and the browser's offset from UTC. Every value
 * is an enumeration or a bounded number. Called only to build a report, so nothing is read from the
 * browser below level 4. `undefined` when the legal check L9 leaves `env` out
 * (`TELEMETRY_REPORT_ENVIRONMENT_ENABLED`), where there is no browser, or when the offset is not
 * one a time zone can have.
 *
 * @param at The time of the error, whose offset from UTC is given
 */
export function readTelemetryEnvironment(at: number): ITelemetryReportEnvironment | undefined {
  if (!TELEMETRY_REPORT_ENVIRONMENT_ENABLED) return undefined
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return undefined
  const tz = telemetryOffset(0 - new Date(at).getTimezoneOffset())
  if (tz === undefined) return undefined
  const agent = typeof navigator.userAgent === 'string' ? navigator.userAgent : ''
  return inFieldOrder<ITelemetryReportEnvironment>(TELEMETRY_REPORT_FIELDS.env, {
    ...browserOf(agent),
    os: operatingSystemOf(agent),
    viewport: viewportOf(window.innerWidth),
    tz
  })
}
