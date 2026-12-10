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
  }
}))

import { IdeaConfigurationModel } from '../models/IdeaConfigurationModel'
import { canEditEveryIdea, readIdeaList, readIdeaProcesses, readLegacyIdeaLists } from './ideaData'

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
  it("reads the process's list through the shared list read, its columns named by the list's fields, the module's fields among them", async () => {
    listRead.result = { listItems: [{ Id: 1, Title: 'Sykkelparkering' }], listColumns: [] }
    const sources: any = { web: {}, portalDataService: {}, termStoreWeb: {} }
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

describe('canEditEveryIdea', () => {
  it("asks the process's list, in one request, whether the user may override «edit own only»", async () => {
    const asked: { title: string; permissions: unknown[] }[] = []
    const web: any = {
      lists: {
        getByTitle: (title: string) => ({
          currentUserHasPermissions: (...permissions: unknown[]) => {
            asked.push({ title, permissions })
            return Promise.resolve(true)
          }
        })
      }
    }
    expect(await canEditEveryIdea(web, processOn('Ideer'))).toBe(true)
    expect(asked.map(({ title, permissions }) => [title, permissions.length])).toEqual([
      ['Ideer', 1]
    ])
  })
})
