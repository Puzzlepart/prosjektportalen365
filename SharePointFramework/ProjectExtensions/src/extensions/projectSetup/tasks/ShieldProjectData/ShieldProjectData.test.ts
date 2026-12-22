// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The service that builds the lists is a stand-in that records
// what it is asked for, in order, fails on the list named in `service.failOn`, and logs
// `service.warning` as the real one logs what it goes on without; the hub is the web the data
// adapter hands it. `@pnp/logging` gets a working `Logger`, which the service and the setup share
// on a page.
jest.mock('@pnp/logging', () => jest.requireActual('../testFixtures').fakeLogging())
const HUB_WEB = { hub: true }
const service = {
  made: [] as any[][],
  lists: [] as Record<string, any>[],
  itemsContentType: [] as any[][],
  failOn: undefined as string | undefined,
  warning: undefined as string | undefined
}
class FakeShieldedProjectService {
  constructor(...args: any[]) {
    service.made.push(args)
  }
  public ensureList(params: Record<string, any>) {
    if (params.listName === service.failOn) return Promise.reject(new Error('Tilgang nektet'))
    if (service.warning) jest.requireMock('@pnp/logging').Logger.write(service.warning, 2)
    service.lists.push(params)
    return Promise.resolve({
      list: {},
      created: true,
      listContentTypeId: params.contentTypeId ? `${params.contentTypeId}00LISTCOPY` : undefined
    })
  }
  public setItemsContentType(...args: any[]) {
    service.itemsContentType.push(args)
    return Promise.resolve()
  }
}
jest.mock('pp365-shared-library', () => ({
  __esModule: true,
  ...jest.requireActual('pp365-shared-library'),
  ShieldedProjectService: FakeShieldedProjectService
}))
jest.mock('data/SPDataAdapter', () => ({
  __esModule: true,
  default: { portalDataService: { web: HUB_WEB } }
}))

import strings from 'ProjectExtensionsStrings'
import resource from 'SharedResources'
import { NO_TEMPLATE_ID } from '../../constants'
import { ShieldProjectData, startShielding } from '.'

const PROJECT = 'https://contoso.sharepoint.com/sites/skjermet'
/** Content type IDs: the hub's own, a template's built on them, and another template's. */
const STATUS = '0x010022252E35737A413FB56A1BA53862F6D5'
const ARCHIVE_LOG = '0x0100D9254F0E5237494285C0BB7BEA0A754A'
const STANDARD_PROJECT = '0x0100805E9E4FEAAB4F0EABAB2600D30DB70C'
const TEMPLATE_PROJECT = '0x0100805E9E4FEAAB4F0EABAB2600D30DB70C00A1B2C3D4E5F60718293A4B5C6D7E8F90'
const TEMPLATE_STATUS = `${STATUS}00B1B2C3D4E5F60718293A4B5C6D7E8F91`
const OTHER_PROJECT = '0x0100805E9E4FEAAB4F0EABAB2600D30DB70C00F1E2D3C4B5A6978869504A3B2C1D0E9F'
const OTHER_STATUS = `${STATUS}00F1E2D3C4B5A6978869504A3B2C1D0E9E`

/**
 * Task parameters for the project site. Its properties list holds one item, with the template
 * parameters given; `updates` records what the task writes to it.
 */
function taskParams(parameters: Record<string, string> = {}, storedParameters = '{}') {
  const updates: Record<string, any>[] = []
  const items = {
    select: () => ({
      top: () => () => Promise.resolve([{ Id: 1, TemplateParameters: storedParameters }])
    }),
    getById: () => ({
      update: (properties: Record<string, any>) => {
        updates.push(properties)
        return Promise.resolve()
      }
    })
  }
  const web = { lists: { getByTitle: () => ({ items }) } }
  const params = {
    web,
    webAbsoluteUrl: PROJECT,
    templateSchema: { Parameters: parameters },
    context: {
      pageContext: {
        site: { id: { toString: () => 'site-2' } },
        legacyPageContext: { groupId: 'group-1' }
      }
    }
  } as any
  return { params, updates, web }
}

/** Setup data for a shielded project, with the insight group named for its lists. */
const shielded = (overrides: Record<string, any> = {}) =>
  ({ isShieldedProject: true, shieldedListGroupNames: ['Porteføljeinnsyn'], ...overrides }) as any

beforeEach(() => {
  service.made = []
  service.lists = []
  service.itemsContentType = []
  service.failOn = undefined
  service.warning = undefined
})

describe('ShieldProjectData', () => {
  it('does nothing for a project that is not shielded', async () => {
    const { params, updates } = taskParams()
    const onProgress = jest.fn()
    expect(await new ShieldProjectData({} as any).execute(params, onProgress)).toBe(params)
    expect(service.made).toEqual([])
    expect(updates).toEqual([])
    expect(onProgress).not.toHaveBeenCalled()
  })

  it("sets up the four lists under the hub lists' titles, from the hub to the project site, and completes the status report list last", async () => {
    const { params, web } = taskParams({
      ProjectContentTypeId: TEMPLATE_PROJECT,
      ProjectStatusContentTypeId: `${STATUS}00B1B2C3D4E5F60718293A4B5C6D7E8F91`
    })
    await new ShieldProjectData(shielded()).execute(params, jest.fn())
    expect(service.made).toEqual([[HUB_WEB, web, PROJECT]])
    expect(service.lists.map(({ listName, template }) => [listName, template])).toEqual([
      [resource.Lists_ProjectProperties_Title, 100],
      [resource.Lists_ArchiveLog_Title, 100],
      [resource.Lists_ProjectStatusAttachments_Title, 101],
      [resource.Lists_ProjectStatus_Title, 100]
    ])
    // Search leaves hidden lists out, and the portfolio finds the properties and the status
    // reports by search: those two are visible, the other two hidden, as on the hub.
    expect(service.lists.map(({ hidden }) => hidden ?? true)).toEqual([false, true, true, false])
    // The template's own content types, the hub's for the archive log, none for the library.
    expect(service.lists.map(({ contentTypeId }) => contentTypeId)).toEqual([
      TEMPLATE_PROJECT,
      ARCHIVE_LOG,
      undefined,
      `${STATUS}00B1B2C3D4E5F60718293A4B5C6D7E8F91`
    ])
  })

  it('makes the list for status reports, empty and visible, when a shielded setup starts: the project is shielded from there', async () => {
    const { params, web } = taskParams()
    await startShielding(params)
    expect(service.made).toEqual([[HUB_WEB, web, PROJECT]])
    expect(service.lists).toEqual([
      { listName: resource.Lists_ProjectStatus_Title, template: 100, hidden: false }
    ])
  })

  it('makes the list for status reports as the task completes it, with the same title, template and visibility', async () => {
    const { params } = taskParams()
    await startShielding(params)
    await new ShieldProjectData(shielded()).execute(params, jest.fn())
    const [started, , , , completed] = service.lists
    expect(completed).toMatchObject(started)
  })

  it('gives the groups for insight read access to every one of the lists', async () => {
    const { params } = taskParams()
    const groups = ['Porteføljeinnsyn', 'Revisjon']
    await new ShieldProjectData(shielded({ shieldedListGroupNames: groups })).execute(
      params,
      jest.fn()
    )
    expect(service.lists.map(({ readerGroupNames }) => readerGroupNames)).toEqual([
      groups,
      groups,
      groups,
      groups
    ])
  })

  it("uses the hub's project and status report content types when the template names none, and gives only the status list the hub list's own columns", async () => {
    const { params } = taskParams()
    await new ShieldProjectData(shielded()).execute(params, jest.fn())
    const [properties, , , status] = service.lists
    // As project information syncs the list (`usePropertiesSync`).
    expect(properties.contentTypeId).toBe(STANDARD_PROJECT)
    expect(status.contentTypeId).toBe(STATUS)
    expect(service.lists.map(({ includeHubListFields }) => !!includeHubListFields)).toEqual([
      false,
      false,
      false,
      true
    ])
    expect(service.itemsContentType).toEqual([
      [
        resource.Lists_ProjectProperties_Title,
        `${STANDARD_PROJECT}00LISTCOPY`,
        { GtSiteId: 'site-2', GtSiteUrl: PROJECT, GtGroupId: 'group-1' }
      ]
    ])
  })

  it("replaces the columns the properties list has of its own, and only that list's: search gives the portfolio and the program no values from them", async () => {
    const { params } = taskParams({ ProjectContentTypeId: TEMPLATE_PROJECT })
    await new ShieldProjectData(shielded()).execute(params, jest.fn())
    expect(service.lists.map(({ replaceListColumns }) => !!replaceListColumns)).toEqual([
      true,
      false,
      false,
      false
    ])
  })

  it("gives the properties item the project content type and the site's ID, URL and group, which the hub's entry has for other projects", async () => {
    const { params } = taskParams({ ProjectContentTypeId: TEMPLATE_PROJECT })
    await new ShieldProjectData(shielded()).execute(params, jest.fn())
    expect(service.itemsContentType).toEqual([
      [
        resource.Lists_ProjectProperties_Title,
        `${TEMPLATE_PROJECT}00LISTCOPY`,
        { GtSiteId: 'site-2', GtSiteUrl: PROJECT, GtGroupId: 'group-1' }
      ]
    ])
  })

  it('without a template, gives the lists the content types of the template the project was set up with, from the template parameters stored on its properties item, and keeps those parameters', async () => {
    const stored = {
      ProjectContentTypeId: TEMPLATE_PROJECT,
      ProjectStatusContentTypeId: TEMPLATE_STATUS,
      ProvisionSiteFields: 'Kolonner for Prosjektportalen (Prosjekt)'
    }
    // A setup stopped before this task, run again with the wizard's «Ikke legg på mal på
    // området»: the template schema has no parameters.
    const { params, updates } = taskParams({}, JSON.stringify(stored))
    await new ShieldProjectData(shielded({ selectedTemplate: { id: NO_TEMPLATE_ID } })).execute(
      params,
      jest.fn()
    )
    expect(service.lists.map(({ contentTypeId }) => contentTypeId)).toEqual([
      TEMPLATE_PROJECT,
      ARCHIVE_LOG,
      undefined,
      TEMPLATE_STATUS
    ])
    expect(service.itemsContentType).toEqual([
      [
        resource.Lists_ProjectProperties_Title,
        `${TEMPLATE_PROJECT}00LISTCOPY`,
        { GtSiteId: 'site-2', GtSiteUrl: PROJECT, GtGroupId: 'group-1' }
      ]
    ])
    expect(updates.map(({ TemplateParameters }) => JSON.parse(TemplateParameters))).toEqual([
      { ...stored, ShieldedProject: true }
    ])
  })

  it("with a template, gives the lists that template's content types, not those stored on the properties item", async () => {
    // «Kjør oppsettveiviser» leaves the stored parameters as they were
    // (`skipUpdateTemplateParameters`), also when another template is chosen.
    const { params } = taskParams(
      { ProjectContentTypeId: TEMPLATE_PROJECT },
      JSON.stringify({
        ProjectContentTypeId: OTHER_PROJECT,
        ProjectStatusContentTypeId: OTHER_STATUS
      })
    )
    await new ShieldProjectData(shielded({ selectedTemplate: { id: 1 } })).execute(
      params,
      jest.fn()
    )
    const [properties, , , status] = service.lists
    expect(properties.contentTypeId).toBe(TEMPLATE_PROJECT)
    expect(status.contentTypeId).toBe(STATUS)
  })

  it.each([
    ['none stored', ''],
    ['not readable', '{"ProjectContentTypeId":'],
    ['none of the content types stored', '{"ProvisionSiteFields":"Kolonner for Prosjektportalen"}']
  ])(
    "without a template and without stored content types it can read (%s), gives the lists the hub's standard content types, and the properties item the site's ID, URL and group",
    async (_, stored) => {
      // A project set up before its template parameters named the content types. Without one the
      // properties list got no content type, and the item no site ID: search did not find the
      // project for the portfolio, and the step still said it went well.
      const { params } = taskParams({}, stored)
      await new ShieldProjectData(shielded({ selectedTemplate: { id: NO_TEMPLATE_ID } })).execute(
        params,
        jest.fn()
      )
      expect(service.lists.map(({ contentTypeId }) => contentTypeId)).toEqual([
        STANDARD_PROJECT,
        ARCHIVE_LOG,
        undefined,
        STATUS
      ])
      expect(service.itemsContentType).toEqual([
        [
          resource.Lists_ProjectProperties_Title,
          `${STANDARD_PROJECT}00LISTCOPY`,
          { GtSiteId: 'site-2', GtSiteUrl: PROJECT, GtGroupId: 'group-1' }
        ]
      ])
    }
  )

  it('records in the template parameters that the project is shielded, keeping what they hold, and only once', async () => {
    const first = taskParams({}, '{"ProjectContentTypeId":"0x0100abc"}')
    await new ShieldProjectData(shielded()).execute(first.params, jest.fn())
    expect(first.updates.map(({ TemplateParameters }) => JSON.parse(TemplateParameters))).toEqual([
      { ProjectContentTypeId: '0x0100abc', ShieldedProject: true }
    ])
    const again = taskParams({}, '{"ShieldedProject":true}')
    await new ShieldProjectData(shielded()).execute(again.params, jest.fn())
    expect(again.updates).toEqual([])
  })

  it('stops with the task error when a list cannot be set up, before it completes the status report list and marks the template parameters', async () => {
    // The list for status reports, made when the setup started (`startShielding`), keeps the
    // project shielded until the setup runs again.
    service.failOn = resource.Lists_ArchiveLog_Title
    const { params, updates } = taskParams()
    const error = await new ShieldProjectData(shielded())
      .execute(params, jest.fn())
      .catch((caught) => caught)
    expect(error.message).toBe(strings.ShieldProjectDataErrorMessage)
    // The error is named after its task.
    expect(error.name).toBe('ShieldProjectData')
    expect(service.lists.map(({ listName }) => listName)).toEqual([
      resource.Lists_ProjectProperties_Title
    ])
    expect(updates).toEqual([])
  })

  it('tells of each field it adds while the lists are set up', async () => {
    const { params } = taskParams()
    const onProgress = jest.fn()
    await new ShieldProjectData(shielded()).execute(params, onProgress)
    expect(onProgress).toHaveBeenCalledWith(
      strings.ShieldProjectDataText,
      strings.ShieldProjectDataSubText,
      'LockClosed'
    )
    const [properties] = service.lists
    properties.progressFunc('Fremdrift')
    expect(onProgress).toHaveBeenLastCalledWith(
      strings.ShieldProjectDataText,
      expect.stringContaining('Fremdrift'),
      'LockClosed'
    )
  })

  it("puts what the service goes on without in the advanced log, without the service's prefix", async () => {
    const { params } = taskParams()
    const onProgress = jest.fn()
    service.warning =
      '(ShieldedProjectService) (_ensureFields) Could not add the field [GtStatusTime] to [Prosjektstatus]: Feltet finnes ikke'
    await new ShieldProjectData(shielded()).execute(params, onProgress)
    const logged = onProgress.mock.calls.filter(([, , , entry]) => entry)
    // Once per list: the stand-in warns of the same field each time it is asked for a list.
    expect(logged).toHaveLength(4)
    expect(logged[0]).toEqual([
      strings.ShieldProjectDataText,
      strings.ShieldProjectDataSubText,
      'LockClosed',
      {
        message:
          '(_ensureFields) Could not add the field [GtStatusTime] to [Prosjektstatus]: Feltet finnes ikke',
        level: 'warning'
      }
    ])
  })
})
