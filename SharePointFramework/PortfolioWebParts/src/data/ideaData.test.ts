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
  readIdea,
  readIdeaList,
  readIdeaPermissions,
  readIdeaProcesses,
  readLegacyIdeaLists,
  readProjectDataForm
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
