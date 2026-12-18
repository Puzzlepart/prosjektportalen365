// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The shared list read (tested on its own in the library) records
// what it is asked for and answers with `listRead.result`.
const listRead: { calls: { options: any; sources: any }[]; result: any } = {
  calls: [],
  result: null
}
jest.mock('pp365-shared-library/lib/data/listData', () => ({
  fetchListData: (options: any, sources: any) => {
    listRead.calls.push({ options, sources })
    return Promise.resolve(listRead.result)
  },
  fetchSingleItem: (options: any, sources: any, id: number, columns: any[]) => {
    listRead.calls.push({ options, sources, id, columns } as any)
    return Promise.resolve({ Id: id, Title: 'Sykkelparkering' })
  }
}))

import { IdeaConfigurationModel } from '../models/IdeaConfigurationModel'
import {
  addIdeaProcess,
  checkIdeaList,
  readIdea,
  readIdeaList,
  readIdeaPermissions,
  readIdeaProcesses,
  readLegacyIdeaLists,
  readProjectDataForm,
  saveIdeaProcess
} from './ideaData'

/**
 * A process as its row in Idékonfigurasjon names it.
 *
 * @param registrationList The idea list, or a pair's registration list
 * @param processingList A pair's processing list
 */
function processOn(registrationList: string, processingList: string = null) {
  return new IdeaConfigurationModel({
    Id: 1,
    Title: 'Standard',
    GtIdeaRegistrationList: registrationList,
    GtIdeaProcessingList: processingList
  } as any)
}

/**
 * The hub's web: Idékonfigurasjon gives `rows` in two pages, as SharePoint pages a long list, and
 * each list in `lists` gives its title and the address of its default view; any other list does
 * not exist. `requests` records what was asked.
 *
 * @param rows The rows of Idékonfigurasjon
 * @param lists The lists that exist, by title
 */
function hubWeb(
  rows: Record<string, any>[] = [],
  lists: Record<string, { Title: string; DefaultViewUrl: string }> = {}
) {
  const requests = { titles: [] as string[], selects: [] as string[][], orderBy: [] as string[] }
  const items: any = {
    select: (...names: string[]) => {
      requests.selects.push(names)
      return items
    },
    orderBy: (field: string) => {
      requests.orderBy.push(field)
      return items
    },
    top: () => items,
    async *[Symbol.asyncIterator]() {
      yield rows.slice(0, 1)
      yield rows.slice(1)
    }
  }
  const web: any = {
    lists: {
      getByTitle: (title: string) => {
        requests.titles.push(title)
        return {
          items,
          select: () => () =>
            title in lists
              ? Promise.resolve(lists[title])
              : Promise.reject(new Error(`List '${title}' does not exist`))
        }
      }
    }
  }
  return { web, requests }
}

beforeEach(() => {
  listRead.calls = []
  listRead.result = null
})

describe('readIdeaProcesses', () => {
  it('gives every row of Idékonfigurasjon as a process, in the order the rows were made', async () => {
    const { web, requests } = hubWeb([
      { Id: 1, Title: 'Standard', GtIdeaRegistrationList: 'Ideer' },
      {
        Id: 4,
        Title: 'Digitalisering',
        GtIdeaRegistrationList: 'Digitaliseringsideer',
        GtIdeaProcessingList: 'Digitaliseringsbehandling'
      }
    ])
    const processes = await readIdeaProcesses(web, 'Idékonfigurasjon')
    expect(requests.titles).toEqual(['Idékonfigurasjon'])
    expect(requests.orderBy).toEqual(['Id'])
    expect(requests.selects[0]).toEqual(
      expect.arrayContaining(['Id', 'Title', 'GtIdeaRegistrationList', 'GtIdeaProcessingList'])
    )
    expect(processes.map((process) => [process.id, process.title, process.isMoved])).toEqual([
      [1, 'Standard', true],
      [4, 'Digitalisering', false]
    ])
  })
})

describe('readIdeaList', () => {
  /**
   * The hub's web as the list's content types answer: `required` names the fields the content
   * type requires, or the read fails.
   *
   * @param required The fields the content type requires
   */
  const webWith = (required: string[] | Error) => ({
    lists: {
      getByTitle: () => ({
        contentTypes: {
          select: () => ({
            expand: () => () =>
              required instanceof Error
                ? Promise.reject(required)
                : Promise.resolve([
                    {
                      FieldLinks: [
                        ...required.map((Name) => ({ Name, Required: true })),
                        { Name: 'GtIdeaOwner', Required: false }
                      ]
                    }
                  ])
          })
        }
      })
    }
  })

  /** The list's fields, as the list read gives them: none required but the title. */
  const fields = () =>
    ['Title', 'GtIdeaBackground', 'GtIdeaOwner'].map((internalName) => ({
      internalName,
      required: internalName === 'Title'
    }))

  it("reads the process's list through the shared list read, its columns named by the list's fields, the module's fields among them", async () => {
    listRead.result = { listItems: [{ Id: 1, Title: 'Sykkelparkering' }], listColumns: [] }
    const sources: any = { web: webWith([]), portalDataService: {}, termStoreWeb: {} }
    const list = await readIdeaList(processOn('Ideer'), sources)
    expect(list).toBe(listRead.result)
    expect(listRead.calls).toEqual([
      {
        options: {
          listName: 'Ideer',
          useProjectContentColumnNames: false,
          alwaysShowFields: expect.arrayContaining([
            'GtIdeaRecommendation',
            'GtIdeaRecommendationComment',
            'GtIdeaDecision',
            'GtIdeaDecisionComment',
            'GtIdeaScore',
            'GtIdeaPriority',
            'Created'
          ])
        },
        sources
      }
    ])
  })

  it("marks the fields the content type requires as required, which the list's fields do not say", async () => {
    listRead.result = { listItems: [], listColumns: [], fields: fields() }
    const sources: any = { web: webWith(['Title', 'GtIdeaBackground']), termStoreWeb: {} }
    const list = await readIdeaList(processOn('Ideer'), sources)
    expect(list.fields.map((field: any) => [field.internalName, field.required])).toEqual([
      ['Title', true],
      ['GtIdeaBackground', true],
      ['GtIdeaOwner', false]
    ])
  })

  it('keeps what the fields say when the content types cannot be read', async () => {
    listRead.result = { listItems: [], listColumns: [], fields: fields() }
    const sources: any = { web: webWith(new Error('Tilgang nektet')), termStoreWeb: {} }
    const list = await readIdeaList(processOn('Ideer'), sources)
    expect(list.fields.map((field: any) => field.required)).toEqual([true, false, false])
  })
})

describe('readIdea', () => {
  it('reads one idea again as the list read gives its rows, with the columns it was given', async () => {
    const sources: any = { web: {}, portalDataService: {}, termStoreWeb: {} }
    const columns: any[] = [{ key: 'Title', fieldName: 'Title' }]
    expect(await readIdea(processOn('Ideer'), 4, columns, sources)).toEqual({
      Id: 4,
      Title: 'Sykkelparkering'
    })
    expect(listRead.calls).toEqual([
      {
        options: expect.objectContaining({
          listName: 'Ideer',
          useProjectContentColumnNames: false
        }),
        sources,
        id: 4,
        columns
      }
    ])
  })
})

describe('readProjectDataForm', () => {
  it("reads an idea's row in Prosjektdata for the form: the list's fields with those its content types require marked, the row and the list's id", async () => {
    const titles: string[] = []
    const web: any = {
      lists: {
        getByTitle: (title: string) => {
          titles.push(title)
          return {
            contentTypes: {
              select: () => ({
                expand: () => () =>
                  Promise.resolve([{ FieldLinks: [{ Name: 'GtProjectOwner', Required: true }] }])
              })
            },
            select: () => () => Promise.resolve({ Id: 'project-data' })
          }
        }
      }
    }
    const getListFields = jest.fn(() =>
      Promise.resolve([
        { InternalName: 'Title', Title: 'Tittel', TypeAsString: 'Text', Required: true },
        { InternalName: 'GtProjectOwner', Title: 'Prosjekteier', TypeAsString: 'User' },
        { InternalName: 'GtSiteUrl', Title: 'Områdeadresse', TypeAsString: 'Text' }
      ])
    )
    const sources: any = { web, portalDataService: { getListFields }, termStoreWeb: web }
    const form = await readProjectDataForm(21, sources)
    expect(form.fields.map((field) => [field.internalName, field.required])).toEqual([
      ['Title', true],
      ['GtProjectOwner', true],
      ['GtSiteUrl', undefined]
    ])
    expect(form.item).toEqual({ Id: 21, Title: 'Sykkelparkering' })
    expect(form.listId).toBe('project-data')
    expect(getListFields).toHaveBeenCalledWith('Prosjektdata', undefined, web)
    expect(listRead.calls).toEqual([
      {
        options: { listName: 'Prosjektdata', useProjectContentColumnNames: false },
        sources,
        id: 21,
        columns: undefined
      }
    ])
    expect(new Set(titles)).toEqual(new Set(['Prosjektdata']))
  })
})

describe('readLegacyIdeaLists', () => {
  it("gives a pair's two lists with the addresses of their default views", async () => {
    const { web } = hubWeb([], {
      Idéregistrering: {
        Title: 'Idéregistrering',
        DefaultViewUrl: '/sites/hub/Lists/Ideregistrering/AllItems.aspx'
      },
      Idébehandling: {
        Title: 'Idébehandling',
        DefaultViewUrl: '/sites/hub/Lists/Idebehandling/AllItems.aspx'
      }
    })
    expect(await readLegacyIdeaLists(web, processOn('Idéregistrering', 'Idébehandling'))).toEqual([
      { title: 'Idéregistrering', url: '/sites/hub/Lists/Ideregistrering/AllItems.aspx' },
      { title: 'Idébehandling', url: '/sites/hub/Lists/Idebehandling/AllItems.aspx' }
    ])
  })

  it('leaves out a list that cannot be read', async () => {
    const { web } = hubWeb([], {
      Idéregistrering: {
        Title: 'Idéregistrering',
        DefaultViewUrl: '/sites/hub/Lists/Ideregistrering/AllItems.aspx'
      }
    })
    expect(await readLegacyIdeaLists(web, processOn('Idéregistrering', 'Idébehandling'))).toEqual([
      { title: 'Idéregistrering', url: '/sites/hub/Lists/Ideregistrering/AllItems.aspx' }
    ])
  })
})

describe('readIdeaPermissions', () => {
  it("asks the process's list in one request what the user may do: add ideas, and edit every idea", async () => {
    const asked: string[] = []
    const answers = [true, false]
    const web: any = {
      lists: {
        getByTitle: (title: string) => ({
          getCurrentUserEffectivePermissions: () => {
            asked.push(title)
            return Promise.resolve({ High: '1', Low: '2' })
          },
          hasPermissions: () => answers.shift()
        })
      }
    }
    expect(await readIdeaPermissions(web, processOn('Ideer'))).toEqual({
      canAdd: true,
      isProcessor: false
    })
    expect(asked).toEqual(['Ideer'])
  })
})

describe('saveIdeaProcess and addIdeaProcess', () => {
  it("saves a process's row, and adds a new one, giving its id (D43)", async () => {
    const update = jest.fn(() => Promise.resolve())
    const add = jest.fn(() => Promise.resolve({ Id: 7, Title: 'Ny' }))
    const titles: string[] = []
    const ids: number[] = []
    const web: any = {
      lists: {
        getByTitle: (title: string) => {
          titles.push(title)
          return {
            items: {
              getById: (id: number) => {
                ids.push(id)
                return { update }
              },
              add
            }
          }
        }
      }
    }
    await saveIdeaProcess(web, 'Idékonfigurasjon', 1, { Title: 'Standard' })
    expect(update).toHaveBeenCalledWith({ Title: 'Standard' })
    expect(await addIdeaProcess(web, 'Idékonfigurasjon', { Title: 'Ny' })).toBe(7)
    expect(add).toHaveBeenCalledWith({ Title: 'Ny' })
    expect([titles, ids]).toEqual([['Idékonfigurasjon', 'Idékonfigurasjon'], [1]])
  })
})

describe('checkIdeaList', () => {
  /** The fields the module reads, as a list made from the template has them. */
  const ALL_FIELDS = [
    'Title',
    'GtIdeaBackground',
    'GtIdeaIssue',
    'GtIdeaPossibleGains',
    'GtIdeaAffectedParties',
    'GtIdeaSolutionProposals',
    'GtIdeaExecutionPlan',
    'GtIdeaCriticalSuccessFactors',
    'GtIdeaResourceRequirements',
    'GtIdeaOtherComments',
    'GtIdeaReporter',
    'GtIdeaRecommendation',
    'GtIdeaRecommendationComment',
    'GtIdeaOwner',
    'GtIdeaSolutionDescription',
    'GtIdeaExpectedGain',
    'GtIdeaExecutionPlanApproach',
    'GtIdeaExecutionResourceNeeds',
    'GtIdeaExecutionSuccessFactors',
    'GtIdeaReference',
    'GtIdeaStrategicValue',
    'GtIdeaStrategicNumber',
    'GtIdeaQualityBenefit',
    'GtIdeaQualityNumber',
    'GtIdeaEconomicBenefit',
    'GtIdeaEconomicNumber',
    'GtIdeaOperationalNeed',
    'GtIdeaOperationalNumber',
    'GtIdeaRisk',
    'GtIdeaRiskNumber',
    'GtIdeaManualScore',
    'GtIdeaManualComment',
    'GtIdeaScore',
    'GtIdeaPriority',
    'GtIdeaProjectData',
    'GtIdeaDecision',
    'GtIdeaDecisionComment'
  ]

  /** The processors' level: contribute and the right that overrides «edit own only» (0x100). */
  const PROCESSORS = { RoleTypeKind: 0, BasePermissions: { High: '432', Low: '1011028975' } }
  /** «Bidra», which lacks that right. */
  const CONTRIBUTE = { RoleTypeKind: 3, BasePermissions: { High: '432', Low: '1011028719' } }
  /** Full Control, which has every right. */
  const FULL_CONTROL = {
    RoleTypeKind: 5,
    BasePermissions: { High: '2147483647', Low: '4294967295' }
  }

  /**
   * The hub's web with one list, as the check reads it.
   *
   * @param list What the list answers, or an error for a read that fails
   */
  const webWith = (list: {
    info?: Record<string, any> | Error
    contentTypes?: Record<string, any>[] | Error
    fields?: string[] | Error
    assignments?: Record<string, any>[][] | Error
  }): any => {
    const answer = (value: any) => () =>
      value instanceof Error ? Promise.reject(value) : Promise.resolve(value)
    return {
      lists: {
        getByTitle: () => ({
          select: () => answer(list.info),
          contentTypes: { select: () => answer(list.contentTypes) },
          fields: {
            select: () =>
              answer(
                list.fields instanceof Error
                  ? list.fields
                  : list.fields?.map((InternalName) => ({ InternalName }))
              )
          },
          roleAssignments: {
            select: () => ({
              expand: () =>
                answer(
                  list.assignments instanceof Error
                    ? list.assignments
                    : list.assignments?.map((bindings) => ({ RoleDefinitionBindings: bindings }))
                )
            })
          }
        })
      }
    }
  }

  /** A list made as the template makes «Ideer». */
  const RIGHT = {
    info: { WriteSecurity: 2, HasUniqueRoleAssignments: true },
    contentTypes: [{ StringId: '0x010051B3FDFBBF5B45AFA27CB969EF36314000AB12' }],
    fields: ALL_FIELDS,
    assignments: [[FULL_CONTROL], [CONTRIBUTE], [PROCESSORS]]
  }

  it('finds a list made as the template makes it right (D42)', async () => {
    expect(await checkIdeaList(webWith(RIGHT), 'Ideer')).toEqual({
      exists: true,
      hasContentType: true,
      missingFields: [],
      editsOwnOnly: true,
      hasProcessorsLevel: true
    })
  })

  it("tells what a list made by hand lacks: the content type, fields, «edit own only» and the processors' level (D6, D42)", async () => {
    const check = await checkIdeaList(
      webWith({
        info: { WriteSecurity: 1, HasUniqueRoleAssignments: true },
        contentTypes: [{ StringId: '0x0100ABC' }],
        fields: ALL_FIELDS.filter((name) => !['GtIdeaScore', 'GtIdeaPriority'].includes(name)),
        // Full Control edits every idea, but is no processors' level.
        assignments: [[FULL_CONTROL], [CONTRIBUTE]]
      }),
      'Håndlagde ideer'
    )
    expect(check).toEqual({
      exists: true,
      hasContentType: false,
      missingFields: ['GtIdeaScore', 'GtIdeaPriority'],
      editsOwnOnly: false,
      hasProcessorsLevel: false
    })
  })

  it("finds no processors' level on a list that inherits the hub's permissions", async () => {
    const check = await checkIdeaList(
      webWith({ ...RIGHT, info: { WriteSecurity: 2, HasUniqueRoleAssignments: false } }),
      'Ideer'
    )
    expect(check.hasProcessorsLevel).toBe(false)
  })

  it('says a list does not exist when it cannot be read, and leaves a part it cannot read unknown', async () => {
    expect(
      await checkIdeaList(webWith({ info: new Error("List 'X' does not exist") }), 'X')
    ).toEqual({ exists: false })
    const check = await checkIdeaList(
      webWith({ ...RIGHT, assignments: new Error('Tilgang nektet') }),
      'Ideer'
    )
    expect([check.hasContentType, check.hasProcessorsLevel]).toEqual([true, undefined])
  })
})
