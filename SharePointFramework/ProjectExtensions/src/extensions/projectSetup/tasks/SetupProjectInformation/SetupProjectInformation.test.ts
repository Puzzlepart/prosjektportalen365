// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The hub is a stand-in: `hub.ideaUpdates` records the idea
// updates, and the entity service passed in the task parameters records the project entries.
const hub = { ideaUpdates: [] as any[] }
jest.mock('../../../../data', () => ({
  SPDataAdapter: {
    portalDataService: {
      updateIdeaData: (...args: any[]) => {
        hub.ideaUpdates.push(args)
        return Promise.resolve(true)
      }
    },
    getMappedProjectProperties: () => Promise.resolve({})
  }
}))
// The first step of a shielded setup is a stand-in too: `steps` records it and the sync of the
// properties list, in order, `synced` what the sync was asked for, and `shielding.fails` makes
// the first step fail.
const steps: string[] = []
const synced: any[] = []
const shielding = { fails: false }
jest.mock('../ShieldProjectData', () => ({
  startShielding: () => {
    steps.push('startShielding')
    return shielding.fails ? Promise.reject(new Error('Tilgang nektet')) : Promise.resolve()
  }
}))

import strings from 'ProjectExtensionsStrings'
import { SetupProjectInformation } from '.'

const PROJECT = 'https://contoso.sharepoint.com/sites/frisbee'

/** Setup data for a project with project data, set up with the default template. */
function setupData(overrides: Record<string, any> = {}) {
  return {
    selectedTemplate: { id: 1, text: 'Standardmal', isProgram: false, isParentProject: false },
    selectedExtensions: [],
    selectedContentConfig: [],
    projectData: { id: 7 },
    ...overrides
  } as any
}

/** Task parameters for the project site; `createNewEntity` stands in for the hub entry. */
function taskParams(createNewEntity: jest.Mock) {
  const items = Object.assign(() => Promise.resolve([]), {
    add: jest.fn(() => Promise.resolve()),
    getById: () => ({ update: jest.fn(() => Promise.resolve()) })
  })
  return {
    templateSchema: { Parameters: { ProjectContentTypeId: '0x0100abc' }, Version: '1.15.0' },
    portalDataService: {
      syncList: (syncParams: any) => {
        steps.push('syncList')
        synced.push(syncParams)
        return Promise.resolve({ list: { items } })
      }
    },
    entityService: { getEntityItem: jest.fn(() => Promise.resolve(undefined)), createNewEntity },
    properties: {},
    context: {
      pageContext: {
        legacyPageContext: { groupId: 'group-1' },
        site: { id: { toString: () => 'site-2' } },
        web: { absoluteUrl: PROJECT, title: 'Frisbeegolfbane' }
      }
    },
    items
  } as any
}

/** The warning entries the task reported to the advanced log. */
const warnings = (onProgress: jest.Mock) =>
  onProgress.mock.calls
    .map(([, , , logEntry]) => logEntry)
    .filter((logEntry) => logEntry?.level === 'warning')
    .map(({ message }) => message)

beforeEach(() => {
  hub.ideaUpdates = []
  steps.length = 0
  synced.length = 0
  shielding.fails = false
})

describe('SetupProjectInformation', () => {
  it('stores the project properties and registers the project on the hub', async () => {
    const createNewEntity = jest.fn(() => Promise.resolve({}))
    const params = taskParams(createNewEntity)
    const onProgress = jest.fn()
    await new SetupProjectInformation(setupData()).execute(params, onProgress)
    expect(params.items.add).toHaveBeenCalled()
    expect(createNewEntity).toHaveBeenCalledWith(
      'group-1',
      PROJECT,
      expect.objectContaining({ GtSiteId: 'site-2', Title: 'Frisbeegolfbane' })
    )
    expect(hub.ideaUpdates).toHaveLength(1)
    expect(warnings(onProgress)).toEqual([])
  })

  it('keeps the list content earlier runs added in the record when the setup runs again', async () => {
    const createNewEntity = jest.fn(() => Promise.resolve({}))
    const params = taskParams(createNewEntity)
    await new SetupProjectInformation(
      setupData({
        addedListContent: 'Fasesjekkpunkter',
        selectedContentConfig: [{ text: 'Planneroppgaver' }, { text: 'Fasesjekkpunkter' }]
      })
    ).execute(params, jest.fn())
    expect(params.items.add).toHaveBeenCalledWith(
      expect.objectContaining({ GtProjectListContent: 'Fasesjekkpunkter, Planneroppgaver' })
    )
  })

  it('stores the project properties but writes nothing to the hub without write access to it', async () => {
    const createNewEntity = jest.fn(() => Promise.resolve({}))
    const params = taskParams(createNewEntity)
    const onProgress = jest.fn()
    await new SetupProjectInformation(setupData({ hasHubWriteAccess: false })).execute(
      params,
      onProgress
    )
    expect(params.items.add).toHaveBeenCalled()
    expect(params.entityService.getEntityItem).not.toHaveBeenCalled()
    expect(createNewEntity).not.toHaveBeenCalled()
    expect(hub.ideaUpdates).toEqual([])
    expect(warnings(onProgress)).toEqual([strings.HubWriteSkippedLogText])
  })

  it('stores the project properties but registers nothing on the hub for a shielded project', async () => {
    const createNewEntity = jest.fn(() => Promise.resolve({}))
    const params = taskParams(createNewEntity)
    const onProgress = jest.fn()
    await new SetupProjectInformation(setupData({ isShieldedProject: true })).execute(
      params,
      onProgress
    )
    expect(params.items.add).toHaveBeenCalled()
    // Read for whether the project is a program or a parent project, and nothing more.
    expect(params.entityService.getEntityItem).toHaveBeenCalledWith('group-1')
    expect(createNewEntity).not.toHaveBeenCalled()
    expect(hub.ideaUpdates).toEqual([])
    expect(warnings(onProgress)).toEqual([])
    expect(onProgress).toHaveBeenCalledWith(
      expect.anything(),
      strings.ShieldedProjectHubWriteSkippedLogText,
      expect.anything(),
      expect.objectContaining({ level: 'info' })
    )
  })

  it('marks a shielded project a program or a parent project as its entry on the hub does, which its own properties lacked', async () => {
    const createNewEntity = jest.fn(() => Promise.resolve({}))
    const params = taskParams(createNewEntity)
    params.entityService.getEntityItem = jest.fn(() =>
      Promise.resolve({ GtIsProgram: true, GtIsParentProject: false, Title: 'Frisbeegolfbane' })
    )
    await new SetupProjectInformation(setupData({ isShieldedProject: true })).execute(
      params,
      jest.fn()
    )
    expect(params.items.add).toHaveBeenCalledWith(
      expect.objectContaining({ GtIsProgram: true, GtIsParentProject: false })
    )
    expect(createNewEntity).not.toHaveBeenCalled()
  })

  it("stores a shielded project's properties with the template's flags when its entry on the hub cannot be read", async () => {
    const params = taskParams(jest.fn(() => Promise.resolve({})))
    params.entityService.getEntityItem = jest.fn(() =>
      Promise.reject(Object.assign(new Error('Access is denied.'), { status: 403 }))
    )
    const onProgress = jest.fn()
    await new SetupProjectInformation(setupData({ isShieldedProject: true })).execute(
      params,
      onProgress
    )
    expect(params.items.add).toHaveBeenCalledWith(
      expect.objectContaining({ GtIsProgram: false, GtIsParentProject: false })
    )
    expect(warnings(onProgress)).toEqual([])
  })

  it('takes no flags from the hub in a setup that does not shield the project', async () => {
    const params = taskParams(jest.fn(() => Promise.resolve({})))
    // The entry exists, so the setup registers nothing; its flags are the hub's own to keep.
    params.entityService.getEntityItem = jest.fn(() => Promise.resolve({ GtIsProgram: true }))
    await new SetupProjectInformation(setupData()).execute(params, jest.fn())
    expect(params.items.add).toHaveBeenCalledWith(
      expect.objectContaining({ GtIsProgram: false, GtIsParentProject: false })
    )
  })

  it('makes the list for status reports before it stores the properties of a shielded project, so a setup that stops later leaves the project shielded', async () => {
    const params = taskParams(jest.fn(() => Promise.resolve({})))
    await new SetupProjectInformation(setupData({ isShieldedProject: true })).execute(
      params,
      jest.fn()
    )
    expect(steps).toEqual(['startShielding', 'syncList'])
    // The project is not shielded yet when its properties list is made: the setup says so itself.
    expect(synced).toEqual([expect.objectContaining({ fromSiteColumns: true })])
  })

  it('makes no list for status reports in a setup that does not shield the project', async () => {
    const params = taskParams(jest.fn(() => Promise.resolve({})))
    await new SetupProjectInformation(setupData()).execute(params, jest.fn())
    expect(steps).toEqual(['syncList'])
    expect(synced).toEqual([expect.objectContaining({ fromSiteColumns: false })])
  })

  it('stores nothing of a shielded project when its list for status reports cannot be made', async () => {
    shielding.fails = true
    const params = taskParams(jest.fn(() => Promise.resolve({})))
    await expect(
      new SetupProjectInformation(setupData({ isShieldedProject: true })).execute(params, jest.fn())
    ).rejects.toMatchObject({ message: strings.SetupProjectInformationErrorMessage })
    expect(steps).toEqual(['startShielding'])
    expect(params.items.add).not.toHaveBeenCalled()
  })

  it('goes on without the hub, and tells the other tasks, when the hub rejects the project entry', async () => {
    const denied = Object.assign(new Error('Access is denied.'), { status: 403 })
    const createNewEntity = jest.fn(() => Promise.reject(denied))
    const data = setupData()
    const onProgress = jest.fn()
    await new SetupProjectInformation(data).execute(taskParams(createNewEntity), onProgress)
    expect(data.hasHubWriteAccess).toBe(false)
    expect(hub.ideaUpdates).toEqual([])
    const [warning] = warnings(onProgress)
    expect(warning).toContain('403')
  })

  it('fails on any other error from the hub', async () => {
    const failed = Object.assign(new Error('Serverfeil'), { status: 500 })
    const createNewEntity = jest.fn(() => Promise.reject(failed))
    const data = setupData()
    await expect(
      new SetupProjectInformation(data).execute(taskParams(createNewEntity), jest.fn())
    ).rejects.toMatchObject({ message: strings.SetupProjectInformationErrorMessage })
    expect(data.hasHubWriteAccess).toBeUndefined()
  })
})
