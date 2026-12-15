import * as fs from 'fs'
import * as path from 'path'
import {
  AWAITING_SETUP_CANDIDATE_LIMIT,
  findSitesAwaitingSetup,
  IGroupSiteProbe,
  IOwnedGroup,
  isAwaitingSetup,
  isMembershipCacheStale,
  PROJECT_SETUP_COMPONENT_IDS,
  selectAwaitingSetupCandidates
} from './awaitingSetup'

/** The channel files at the repository root, from `lib-commonjs/data`, where the compiled test runs. */
const CHANNELS = path.resolve(__dirname, '../../../../channels')

const HUB = '11111111-1111-1111-1111-111111111111'
const NOW = new Date('2026-11-26T12:00:00Z')

/** A Microsoft 365 group created the given number of days before `NOW`. */
function group(id: string, daysOld: number, overrides: Partial<IOwnedGroup> = {}): IOwnedGroup {
  return {
    id,
    displayName: `Gruppe ${id}`,
    createdDateTime: new Date(NOW.getTime() - daysOld * 24 * 60 * 60 * 1000).toISOString(),
    groupTypes: ['Unified'],
    ...overrides
  }
}

/** What is read from a site of the hub that still carries the setup extension. */
function probe(overrides: Partial<IGroupSiteProbe> = {}): IGroupSiteProbe {
  return {
    url: 'https://contoso.sharepoint.com/sites/nytt',
    siteId: '22222222-2222-2222-2222-222222222222',
    hubSiteId: HUB,
    customActionComponentIds: [PROJECT_SETUP_COMPONENT_IDS[0]],
    ...overrides
  }
}

describe('selectAwaitingSetupCandidates', () => {
  it('keeps the Microsoft 365 groups within the age limit that no project belongs to, newest first', () => {
    const candidates = selectAwaitingSetupCandidates(
      [
        group('old', 61),
        group('week', 7),
        group('today', 0),
        group('project', 1),
        group('security', 1, { groupTypes: [] }),
        group('undated', 1, { createdDateTime: undefined })
      ],
      ['{PROJECT}', null],
      60,
      NOW
    )
    expect(candidates.map(({ id }) => id)).toEqual(['today', 'week'])
  })

  it('looks none up when the limit is 0 or not set', () => {
    expect(selectAwaitingSetupCandidates([group('a', 1)], [], 0, NOW)).toEqual([])
    expect(selectAwaitingSetupCandidates([group('a', 1)], [], undefined, NOW)).toEqual([])
  })

  it('stops at the newest groups, so a user who owns many costs a bounded number of requests', () => {
    const groups = Array.from({ length: AWAITING_SETUP_CANDIDATE_LIMIT + 5 }, (_, index) =>
      group(`g${index}`, index)
    )
    const candidates = selectAwaitingSetupCandidates(groups, [], 60, NOW)
    expect(candidates).toHaveLength(AWAITING_SETUP_CANDIDATE_LIMIT)
    expect(candidates[0].id).toBe('g0')
  })
})

describe('PROJECT_SETUP_COMPONENT_IDS', () => {
  it("holds the setup extension's id on every release channel, and no other", () => {
    // A channel build swaps the ids in the manifests, not in TypeScript: a channel whose id is not
    // here shows none of its sites that await the setup, and no test of the lookup would tell.
    const ids = fs
      .readdirSync(CHANNELS)
      .filter((file) => file.endsWith('.json') && !file.startsWith('$'))
      .map((file) => JSON.parse(fs.readFileSync(path.join(CHANNELS, file), 'utf8')))
      .map((channel) => channel.spfx.solutions.ProjectExtensions.components.ProjectSetup)
    expect(ids.length).toBeGreaterThan(1)
    expect([...PROJECT_SETUP_COMPONENT_IDS].sort()).toEqual([...ids].sort())
  })
})

describe('isAwaitingSetup', () => {
  it('is a site of the hub that carries the setup extension of any channel', () => {
    for (const id of PROJECT_SETUP_COMPONENT_IDS) {
      expect(isAwaitingSetup(probe({ customActionComponentIds: [id.toUpperCase()] }), HUB)).toBe(
        true
      )
    }
    expect(isAwaitingSetup(probe({ hubSiteId: `{${HUB.toUpperCase()}}` }), HUB)).toBe(true)
  })

  it('is not a site joined to the hub without the setup extension, which is no project', () => {
    expect(isAwaitingSetup(probe({ customActionComponentIds: [] }), HUB)).toBe(false)
    expect(isAwaitingSetup(probe({ customActionComponentIds: ['another'] }), HUB)).toBe(false)
  })

  it('is not a site of another hub or of none, the hub itself, or a site that was not read', () => {
    const none = '00000000-0000-0000-0000-000000000000'
    expect(isAwaitingSetup(probe({ hubSiteId: none }), HUB)).toBe(false)
    expect(isAwaitingSetup(probe({ hubSiteId: 'another-hub' }), HUB)).toBe(false)
    expect(isAwaitingSetup(probe({ siteId: HUB }), HUB)).toBe(false)
    expect(isAwaitingSetup(undefined, HUB)).toBe(false)
  })
})

describe('findSitesAwaitingSetup', () => {
  it('gives the sites that await the setup, by their group, and leaves out a site that fails to read', async () => {
    const probes: Record<string, () => Promise<IGroupSiteProbe | undefined>> = {
      ready: () => Promise.resolve(probe({ url: '/sites/ready', siteId: 'site-ready' })),
      provisioning: () => Promise.resolve(undefined),
      denied: () => Promise.reject(new Error('403')),
      other: () => Promise.resolve(probe({ customActionComponentIds: [] }))
    }
    const sites = await findSitesAwaitingSetup(
      Object.keys(probes).map((id) => group(id, 1)),
      HUB,
      (groupId) => probes[groupId]()
    )
    expect(sites).toEqual([
      { groupId: 'ready', siteId: 'site-ready', title: 'Gruppe ready', url: '/sites/ready' }
    ])
  })
})

describe('isMembershipCacheStale', () => {
  const minutesOld = (minutes: number) => minutes / (24 * 60)

  it('is stale when a group made just now has a project and is not among the memberships', () => {
    expect(isMembershipCacheStale([group('a', minutesOld(10))], ['A'], ['b'], NOW)).toBe(true)
  })

  it('is current when the memberships have the group, whatever the braces and the case', () => {
    expect(isMembershipCacheStale([group('a', minutesOld(10))], ['a'], ['{A}'], NOW)).toBe(false)
  })

  it('is current when the group has no project yet: its site awaits the setup', () => {
    expect(isMembershipCacheStale([group('a', minutesOld(10))], [], [], NOW)).toBe(false)
  })

  it('never counts an older group, which the user may own without being a member of', () => {
    expect(isMembershipCacheStale([group('a', 2)], ['a'], [], NOW)).toBe(false)
    expect(
      isMembershipCacheStale([group('a', 0, { createdDateTime: undefined })], ['a'], [], NOW)
    ).toBe(false)
  })
})
