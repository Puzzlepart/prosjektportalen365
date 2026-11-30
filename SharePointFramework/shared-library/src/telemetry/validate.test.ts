import {
  inFieldOrder,
  isTelemetryComponent,
  isTelemetryErrorCode,
  isTelemetrySiteType,
  isTelemetryTimingMetric,
  isTelemetryUsage,
  normalizeGuid,
  normalizeHost,
  normalizeHubUrl,
  normalizeVersion,
  normalizeWebUrl,
  randomGuid,
  sanitizeHeartbeat,
  telemetryHttpStatus,
  telemetryOffset,
  timingBucketOf,
  utf8ByteLength
} from './validate'

const HOST = 'contoso.sharepoint.com'

/** The runtime checks behind the typed tracking calls: only what the contract names gets through. */
describe('the contract checks', () => {
  it('know the components, site types, error codes and metrics of the contract', () => {
    expect(isTelemetryComponent('Footer')).toBe(true)
    expect(isTelemetryComponent('ProgramAdministrationWebpart')).toBe(true)
    expect(isTelemetryComponent('ProgramAdministrationWebPart')).toBe(false)
    expect(isTelemetryComponent('ProjectUpgrade')).toBe(false)
    expect(isTelemetryComponent('footer')).toBe(false)
    expect(isTelemetryComponent(undefined)).toBe(false)
    expect(isTelemetrySiteType('parent')).toBe(true)
    expect(isTelemetrySiteType('portfolio')).toBe(false)
    expect(isTelemetryErrorCode('render_failed')).toBe(true)
    expect(isTelemetryErrorCode('Render failed')).toBe(false)
    expect(isTelemetryTimingMetric('init')).toBe(true)
    expect(isTelemetryTimingMetric('dataLoad')).toBe(false)
    expect(telemetryHttpStatus(404)).toBe(404)
    expect(telemetryHttpStatus(418)).toBeUndefined()
    expect(telemetryHttpStatus('404')).toBeUndefined()
  })

  it('let a component count only its own events, with their own variants', () => {
    expect(isTelemetryUsage('Footer', 'page.viewed')).toBe(true)
    expect(isTelemetryUsage('Footer', 'page.viewed', null)).toBe(true)
    expect(isTelemetryUsage('ProjectSetup', 'setup.completed', 'rerun')).toBe(true)
    expect(isTelemetryUsage('ProjectSetup', 'setup.completed')).toBe(true)
    expect(isTelemetryUsage('ProjectSetup', 'setup.completed', 'approve')).toBe(false)
    expect(isTelemetryUsage('ProjectSetup', 'setup.failed', 'new')).toBe(false)
    expect(isTelemetryUsage('Footer', 'loaded')).toBe(false)
    expect(isTelemetryUsage('Footer', 'toString')).toBe(false)
    expect(isTelemetryUsage('Footer', 'hasOwnProperty')).toBe(false)
    expect(isTelemetryUsage('Footer', 7)).toBe(false)
    expect(isTelemetryUsage(undefined, 'page.viewed')).toBe(false)
  })

  it('put a duration in its bucket', () => {
    expect([0, 249.9, 250, 7999, 8000].map(timingBucketOf)).toEqual([0, 0, 1, 5, 6])
    expect([-0.1, NaN, Infinity, '5', null].map(timingBucketOf)).toEqual([-1, -1, -1, -1, -1])
  })
})

describe('the normalisers', () => {
  it('normalizeGuid strips braces, lowercases, and takes only a GUID that is not empty', () => {
    const guid = '5c7d2f6a-3b1e-4d8c-9a0f-6e2b1c4d7f80'
    expect(normalizeGuid(`{${guid.toUpperCase()}}`)).toBe(guid)
    expect(normalizeGuid(` ${guid} `)).toBe(guid)
    expect(normalizeGuid('00000000-0000-0000-0000-000000000000')).toBe('')
    expect(normalizeGuid(guid.replace(/-/g, ''))).toBe('')
    expect(normalizeGuid(`${guid}0`)).toBe('')
    expect(normalizeGuid('')).toBe('')
    expect(normalizeGuid(undefined)).toBe('')
    expect(normalizeGuid({ toString: () => guid })).toBe('')
  })

  it('normalizeHost takes a SharePoint Online host only', () => {
    expect(normalizeHost('Contoso.SharePoint.com')).toBe(HOST)
    expect(normalizeHost('contoso-my.sharepoint.com')).toBe('contoso-my.sharepoint.com')
    expect(normalizeHost('contoso.sharepoint.com:443')).toBe('')
    expect(normalizeHost('contoso.sharepoint.com.example.org')).toBe('')
    expect(normalizeHost('sharepoint.com')).toBe('')
    expect(normalizeHost('a.b.sharepoint.com')).toBe('')
    expect(normalizeHost('localhost')).toBe('')
    expect(normalizeHost(`${'a'.repeat(120)}.sharepoint.com`)).toBe('')
    expect(normalizeHost(undefined)).toBe('')
  })

  it('normalizeHubUrl takes a site collection on the host, and gives it without a trailing slash', () => {
    expect(normalizeHubUrl('https://contoso.sharepoint.com/sites/PP365/', HOST)).toBe(
      'https://contoso.sharepoint.com/sites/pp365'
    )
    expect(normalizeHubUrl('https://contoso.sharepoint.com/teams/pp', HOST)).toBe(
      'https://contoso.sharepoint.com/teams/pp'
    )
    expect(normalizeHubUrl('https://contoso.sharepoint.com', HOST)).toBe(
      'https://contoso.sharepoint.com'
    )
    expect(normalizeHubUrl('https://contoso.sharepoint.com/sites/pp/sub', HOST)).toBe('')
    expect(normalizeHubUrl('https://contoso.sharepoint.com/personal/kari', HOST)).toBe('')
    expect(normalizeHubUrl('https://contoso.sharepoint.com/sites/pp?x=1', HOST)).toBe('')
    expect(normalizeHubUrl('https://contoso.sharepoint.com/sites/p p', HOST)).toBe('')
    expect(normalizeHubUrl('/sites/pp', HOST)).toBe('')
    expect(normalizeHubUrl('https://contoso.sharepoint.com/sites/pp', '')).toBe('')
    expect(normalizeHubUrl(undefined, HOST)).toBe('')
    expect(normalizeHubUrl(`https://contoso.sharepoint.com/sites/${'p'.repeat(500)}`, HOST)).toBe(
      ''
    )
  })

  it('normalizeVersion gives the three-part version', () => {
    expect(normalizeVersion('1.15.0')).toBe('1.15.0')
    expect(normalizeVersion('1.15.0.0')).toBe('1.15.0')
    expect(normalizeVersion('1.15.0.a1b2c3d')).toBe('1.15.0')
    expect(normalizeVersion('1.15.0-beta.1')).toBe('1.15.0')
    expect(normalizeVersion(' 1.15.0 ')).toBe('1.15.0')
    expect(normalizeVersion('1.15')).toBe('')
    expect(normalizeVersion('v1.15.0')).toBe('')
    expect(normalizeVersion('1.1500.0')).toBe('')
    expect(normalizeVersion('*')).toBe('')
    expect(normalizeVersion(undefined)).toBe('')
  })

  it('sanitizeHeartbeat keeps the fields and values of the contract', () => {
    expect(
      sanitizeHeartbeat({
        channel: 'i18n',
        templateVersion: '1.15.0',
        hubLanguage: 'en-US',
        projects: 0,
        programs: 100000,
        parentProjects: 3
      })
    ).toEqual({
      channel: 'i18n',
      templateVersion: '1.15.0',
      hubLanguage: 'en-US',
      projects: 0,
      programs: 100000,
      parentProjects: 3
    })
    expect(sanitizeHeartbeat(undefined)).toEqual({ channel: 'unknown', hubLanguage: 'other' })
    expect(
      sanitizeHeartbeat({
        channel: 'main',
        hubLanguage: 'nb-NO',
        templateVersion: 'Standardmal',
        projects: '12',
        programs: 1.5,
        parentProjects: NaN
      } as never)
    ).toEqual({ channel: 'main', hubLanguage: 'nb-NO' })
  })

  it('utf8ByteLength counts the bytes of a text as it is sent', () => {
    expect(utf8ByteLength('')).toBe(0)
    expect(utf8ByteLength('{"n":1}')).toBe(7)
    expect(utf8ByteLength('æøå')).toBe(6)
    expect(utf8ByteLength('€')).toBe(3)
    expect(utf8ByteLength('😀')).toBe(4)
    expect(utf8ByteLength('a😀b')).toBe(6)
  })
})

/** What a report (level 4) and the batches build on. */
describe('the helpers of level 4', () => {
  it('normalizeWebUrl takes a web on the host, without query, fragment or trailing slash', () => {
    expect(normalizeWebUrl('https://contoso.sharepoint.com/sites/Nytt-Bygg/', HOST)).toBe(
      'https://contoso.sharepoint.com/sites/Nytt-Bygg'
    )
    expect(normalizeWebUrl('https://Contoso.SharePoint.com/sites/x/Sub?a=1#b', HOST)).toBe(
      'https://contoso.sharepoint.com/sites/x/Sub'
    )
    expect(normalizeWebUrl('https://contoso.sharepoint.com', HOST)).toBe(
      'https://contoso.sharepoint.com'
    )
    expect(normalizeWebUrl('https://contoso.sharepoint.com.example.org/sites/x', HOST)).toBe('')
    expect(normalizeWebUrl('http://contoso.sharepoint.com/sites/x', HOST)).toBe('')
    expect(normalizeWebUrl('/sites/x', HOST)).toBe('')
    expect(normalizeWebUrl('https://contoso.sharepoint.com/sites/x', '')).toBe('')
    expect(normalizeWebUrl(undefined, HOST)).toBe('')
    expect(normalizeWebUrl(`https://contoso.sharepoint.com/sites/${'x'.repeat(500)}`, HOST)).toBe(
      ''
    )
  })

  it('telemetryOffset takes whole minutes a time zone can have', () => {
    expect(telemetryOffset(60)).toBe(60)
    expect(telemetryOffset(-720)).toBe(-720)
    expect(telemetryOffset(840)).toBe(840)
    expect(Object.is(telemetryOffset(-0), 0)).toBe(true)
    expect(telemetryOffset(-721)).toBeUndefined()
    expect(telemetryOffset(841)).toBeUndefined()
    expect(telemetryOffset(5.5)).toBeUndefined()
    expect(telemetryOffset('60')).toBeUndefined()
    expect(telemetryOffset(NaN)).toBeUndefined()
  })

  it('inFieldOrder writes the named fields in their order, and leaves out what is undefined', () => {
    const ordered = inFieldOrder(['a', 'b', 'c'], { c: 3, b: undefined, a: 1, d: 4 } as object)
    expect(JSON.stringify(ordered)).toBe('{"a":1,"c":3}')
  })

  it('randomGuid gives a lowercase GUID v4, with or without crypto.randomUUID', () => {
    const scope = globalThis as any
    const descriptor = Object.getOwnPropertyDescriptor(scope, 'crypto')
    try {
      Object.defineProperty(scope, 'crypto', {
        configurable: true,
        value: { randomUUID: () => 'C41F7A2E-9D38-4B6A-8E15-7A0C3F9B2D64' }
      })
      expect(randomGuid()).toBe('c41f7a2e-9d38-4b6a-8e15-7a0c3f9b2d64')
      Object.defineProperty(scope, 'crypto', { configurable: true, value: {} })
      const guids = [randomGuid(), randomGuid()]
      guids.forEach((guid) =>
        expect(guid).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
        )
      )
      expect(guids[0]).not.toBe(guids[1])
    } finally {
      delete scope.crypto
      if (descriptor) Object.defineProperty(scope, 'crypto', descriptor)
    }
  })
})
