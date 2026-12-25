// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. Microsoft Graph is a stand-in for Planner that keeps the plans,
// buckets and tasks it is sent; the task's waits and the waits between retries take no time; the
// hub's log list is a stand-in that records what is logged to it.

/** A failed request, as Graph's client reports it: an error with the response's status. */
function graphError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode })
}

/**
 * Planner behind Microsoft Graph. A bucket keeps the order hint it was sent: the hint the service
 * calculates from it sorts in the same place, and a board shows its buckets sorted by their hints,
 * character by character (https://learn.microsoft.com/graph/api/resources/planner-order-hint-format).
 */
const planner = {
  plans: [] as Array<Record<string, any>>,
  buckets: [] as Array<Record<string, any>>,
  tasks: [] as Array<Record<string, any>>,
  planDetails: {} as Record<string, any>,
  taskDetails: {} as Record<string, Record<string, any>>,
  /** Every request sent, as `<method> <url>` */
  requests: [] as string[],
  /** The starts of the requests that are throttled, each once, before they are answered */
  throttled: [] as string[],
  /** The starts of the requests answered with a status code once each, as for an object not in place */
  notReady: [] as Array<[start: string, statusCode: number]>,
  /** The titles of the tasks Planner refuses */
  refused: [] as string[]
}

/** An object with the properties `select` names only, as Graph answers a `$select`. */
function selected(item: Record<string, any>, select?: string[]) {
  return select ? Object.fromEntries(select.map((name) => [name, item[name]])) : item
}

/** Answers one request as Planner would, after throttling it once if the test asks for that. */
function graph(method: string, url: string, body?: Record<string, any>, select?: string[]): any {
  const request = `${method} ${url}`
  planner.requests.push(request)
  const throttled = planner.throttled.findIndex((start) => request.startsWith(start))
  if (throttled !== -1) {
    planner.throttled.splice(throttled, 1)
    throw graphError(429, 'Too many requests')
  }
  const notReady = planner.notReady.findIndex(([start]) => request.startsWith(start))
  if (notReady !== -1) {
    const [[, statusCode]] = planner.notReady.splice(notReady, 1)
    throw graphError(statusCode, 'Not ready')
  }
  const [, id] = /^planner\/(?:plans|buckets|tasks)\/([^/]+)/.exec(url) ?? []
  switch (true) {
    case method === 'GET' && /^groups\/.+\/planner\/plans$/.test(url):
      return planner.plans.map((plan) => selected(plan, select))
    case method === 'POST' && url === 'planner/plans':
      planner.plans.push({ id: `plan-${planner.plans.length + 1}`, ...body })
      return planner.plans[planner.plans.length - 1]
    case method === 'GET' && /^planner\/plans\/.+\/buckets$/.test(url):
      return planner.buckets
        .filter((bucket) => bucket.planId === id)
        .map((bucket) => selected(bucket, select))
    case method === 'POST' && url === 'planner/buckets':
      planner.buckets.push({ id: `bucket-${planner.buckets.length + 1}`, ...body })
      return planner.buckets[planner.buckets.length - 1]
    case method === 'GET' && /^planner\/buckets\/.+\/tasks$/.test(url):
      return planner.tasks.filter((task) => task.bucketId === id).map((t) => selected(t, select))
    case method === 'POST' && url === 'planner/tasks':
      if (planner.refused.includes(body.title)) throw graphError(400, 'Bad request')
      planner.tasks.push({ id: `task-${planner.tasks.length + 1}`, ...body })
      return planner.tasks[planner.tasks.length - 1]
    case method === 'GET' && /\/details$/.test(url):
      return { '@odata.etag': `W/"${id}"` }
    case method === 'PATCH' && /^planner\/plans\/.+\/details$/.test(url):
      planner.planDetails = body
      return undefined
    case method === 'PATCH' && /^planner\/tasks\/.+\/details$/.test(url):
      planner.taskDetails[id] = body
      return undefined
    default:
      throw new Error(`The stand-in for Planner has no answer to ${request}`)
  }
}

/** The request as a promise, so a failure is a rejection, as Graph's is. */
function send(method: string, url: string, body?: string, select?: string[]): Promise<any> {
  try {
    return Promise.resolve(graph(method, url, body && JSON.parse(body), select))
  } catch (error) {
    return Promise.reject(error)
  }
}

jest.mock('msgraph-helper', () => ({
  __esModule: true,
  default: {
    Get: (url: string, select?: string[]) => send('GET', url, undefined, select),
    Post: (url: string, body: string) => send('POST', url, body),
    Patch: (url: string, body: string) => send('PATCH', url, body)
  }
}))
/** The waits the task has asked for, in seconds */
const waits: number[] = []
jest.mock('pp365-shared-library/lib/util/sleep', () => ({
  sleep: (seconds: number) => Promise.resolve(waits.push(seconds))
}))
const hubLog: Array<{ message: string; level: string }> = []
jest.mock('pp365-shared-library/lib/logging', () => ({
  ListLogger: {
    init: () => undefined,
    log: (entry: { message: string; level: string }) => Promise.resolve(hubLog.push(entry))
  }
}))
jest.mock('data', () => ({
  SPDataAdapter: { portalDataService: { web: { lists: { getByTitle: () => ({}) } } } }
}))

import strings from 'ProjectExtensionsStrings'
import { format } from 'pp365-shared-library'
import { IPlannerConfiguration, PlannerConfiguration, TaskAttachment } from '.'

const SITE = 'https://contoso.sharepoint.com/sites/frisbeegolfbane'
const PLAN = 'Oppgaver - Frisbeegolfbane'

/** Runs the task on the project «Frisbeegolfbane», whose group is `group-1`. */
function setUpPlan(configuration: IPlannerConfiguration, labels: string[] = [], data: any = {}) {
  const pageContext = {
    web: { title: 'Frisbeegolfbane', absoluteUrl: SITE },
    site: { absoluteUrl: SITE },
    legacyPageContext: { groupId: 'group-1' }
  }
  const onProgress = jest.fn()
  const task = new PlannerConfiguration('Oppgaver', data, configuration, labels)
  return task.execute({ context: { pageContext } } as any, onProgress).then((params) => ({
    params,
    onProgress
  }))
}

/** Buckets with one task each, named after the bucket. */
function buckets(...names: string[]): IPlannerConfiguration {
  return Object.fromEntries(
    names.map((name) => [name, { [`Oppgave i ${name}`]: { previewType: 'automatic' } }])
  )
}

/** The plan's buckets as its board shows them: sorted by their order hints. */
function board(planId = 'plan-1') {
  return planner.buckets
    .filter((bucket) => bucket.planId === planId)
    .sort((a, b) => (a.orderHint < b.orderHint ? -1 : a.orderHint > b.orderHint ? 1 : 0))
    .map((bucket) => bucket.name)
}

/** The requests sent that start with `start`. */
function requests(start: string) {
  return planner.requests.filter((request) => request.startsWith(start))
}

beforeEach(() => {
  Object.assign(planner, { plans: [], buckets: [], tasks: [], planDetails: {}, taskDetails: {} })
  Object.assign(planner, { requests: [], throttled: [], notReady: [], refused: [] })
  hubLog.length = 0
  waits.length = 0
})

describe('PlannerConfiguration', () => {
  it('creates the buckets of a new plan in the order of the configuration, not by name', async () => {
    const phases = ['Tidlig fase', 'Konkretisering', 'Gjennomføring', 'Overlevering til drift']
    const { params, onProgress } = await setUpPlan(buckets(...phases))
    expect(planner.plans).toEqual([{ id: 'plan-1', title: PLAN, owner: 'group-1' }])
    expect(board()).toEqual(phases)
    // Each bucket is placed after the one before it. With ` !` on every bucket, as until 1.15.1,
    // they all had the same place, and their order was the service's to choose.
    expect(planner.buckets.map((bucket) => bucket.orderHint)).toEqual([
      ' !',
      ' ! !',
      ' ! ! !',
      ' ! ! ! !'
    ])
    expect(onProgress).toHaveBeenLastCalledWith(
      strings.PlannerConfigurationText,
      format(strings.CreatingPlannerTaskText, 'Overlevering til drift'),
      'PlannerLogo'
    )
    expect(params.templateParameters).toEqual({ defaultPlanId: 'plan-1' })
  })

  it('places a bucket that is new to a plan after the bucket before it, and keeps those the plan has', async () => {
    planner.plans.push({ id: 'plan-1', title: PLAN, owner: 'group-1' })
    planner.buckets.push(
      { id: 'bucket-1', planId: 'plan-1', name: 'Idé', orderHint: '8585' },
      { id: 'bucket-2', planId: 'plan-1', name: 'Planlegge', orderHint: 'Bv' },
      { id: 'bucket-3', planId: 'plan-2', name: 'Konsept', orderHint: 'A' }
    )
    await setUpPlan(buckets('Idé', 'Konsept', 'Planlegge', 'Gjennomføre'))
    expect(requests('POST planner/plans')).toEqual([])
    expect(planner.buckets.slice(3)).toEqual([
      { id: 'bucket-4', planId: 'plan-1', name: 'Konsept', orderHint: '8585 !' },
      { id: 'bucket-5', planId: 'plan-1', name: 'Gjennomføre', orderHint: 'Bv !' }
    ])
    expect(board()).toEqual(['Idé', 'Konsept', 'Planlegge', 'Gjennomføre'])
  })

  it('creates the tasks of a bucket in the order of the configuration, and skips those the bucket has', async () => {
    planner.plans.push({ id: 'plan-1', title: PLAN, owner: 'group-1' })
    planner.buckets.push({ id: 'bucket-1', planId: 'plan-1', name: 'Konsept', orderHint: ' !' })
    planner.tasks.push({ id: 'task-1', bucketId: 'bucket-1', title: 'Velge bane' })
    await setUpPlan({
      Konsept: {
        'Avklare mål': { name: 'Avklare mål', previewType: 'automatic' },
        'Velge bane': { name: 'Velge bane', previewType: 'automatic' },
        'Søke støtte': { name: 'Søke støtte', previewType: 'automatic' }
      }
    })
    expect(requests('POST planner/buckets')).toEqual([])
    expect(planner.tasks.map((task) => task.title)).toEqual([
      'Velge bane',
      'Avklare mål',
      'Søke støtte'
    ])
    expect(planner.tasks[1]).toMatchObject({ bucketId: 'bucket-1', planId: 'plan-1' })
  })

  it("gives the plan its labels, and a task the labels and details of its row in the hub's list", async () => {
    await setUpPlan(
      {
        Konsept: {
          'Avklare mål': {
            name: 'Avklare mål',
            description: 'Hva skal banen brukes til?',
            checklist: ['Snakke med klubben', 'Snakke med kommunen'],
            labels: ['Forhåndsdefinert'],
            attachments: [new TaskAttachment('{site}/Delte dokumenter/Mal.docx;Mal')],
            previewType: 'checklist'
          },
          'Velge bane': { previewType: 'automatic' }
        }
      },
      ['Go/No-go', 'Forhåndsdefinert']
    )
    expect(planner.planDetails).toEqual({
      categoryDescriptions: { category1: 'Go/No-go', category2: 'Forhåndsdefinert' }
    })
    expect(planner.tasks.map((task) => [task.title, task.appliedCategories])).toEqual([
      ['Avklare mål', { category1: false, category2: true }],
      // A task without labels has none of the plan's.
      ['Velge bane', {}]
    ])
    // Only the task with details gets them.
    expect(Object.keys(planner.taskDetails)).toEqual(['task-1'])
    const details = planner.taskDetails['task-1']
    expect(details).toMatchObject({
      description: 'Hva skal banen brukes til?',
      previewType: 'checklist',
      references: {
        // Planner takes no «.» or «:» in a reference's address.
        'https%3A//contoso%2Esharepoint%2Ecom/sites/frisbeegolfbane/Delte dokumenter/Mal%2Edocx': {
          '@odata.type': 'microsoft.graph.plannerExternalReference',
          alias: 'Mal',
          type: 'Word'
        }
      }
    })
    expect(Object.values(details.checklist).map((item: any) => item.title)).toEqual([
      'Snakke med klubben',
      'Snakke med kommunen'
    ])
    expect(hubLog).toEqual([])
  })

  it("keeps to Planner's limits of 25 labels, 20 checklist items and 10 references, and logs what it left out", async () => {
    const numbered = (count: number, text: string) =>
      Array.from({ length: count }, (_, index) => `${text} ${index + 1}`)
    await setUpPlan(
      {
        Konsept: {
          'Avklare mål': {
            name: 'Avklare mål',
            checklist: numbered(21, 'Punkt'),
            attachments: numbered(11, 'https://contoso.sharepoint.com/vedlegg').map(
              (url) => new TaskAttachment(url)
            ),
            previewType: 'automatic'
          }
        }
      },
      numbered(26, 'Etikett')
    )
    expect(Object.keys(planner.planDetails.categoryDescriptions)).toHaveLength(25)
    expect(Object.keys(planner.taskDetails['task-1'].checklist)).toHaveLength(20)
    expect(Object.keys(planner.taskDetails['task-1'].references)).toHaveLength(10)
    expect(hubLog).toEqual([
      expect.objectContaining({ message: format(strings.PlannerTagsLimitLogText, PLAN) }),
      expect.objectContaining({
        message: format(strings.PlannerTaskChecklistLimitLogText, 'Avklare mål')
      }),
      expect.objectContaining({
        message: format(strings.PlannerTaskAttachmentLimitLogText, 'Avklare mål')
      })
    ])
  })

  it('logs nothing to the hub for a user who cannot write there', async () => {
    const labels = Array.from({ length: 26 }, (_, index) => `Etikett ${index + 1}`)
    await setUpPlan(buckets('Konsept'), labels, { hasHubWriteAccess: false })
    expect(Object.keys(planner.planDetails.categoryDescriptions)).toHaveLength(25)
    expect(hubLog).toEqual([])
  })

  it('sends a request again when Microsoft Graph throttles it', async () => {
    planner.throttled = [
      'GET groups/',
      'POST planner/plans',
      'GET planner/plans/plan-1/details',
      'GET planner/plans/plan-1/buckets',
      'POST planner/buckets',
      'GET planner/buckets/',
      'POST planner/tasks',
      'GET planner/tasks/'
    ]
    await setUpPlan({ Konsept: { 'Avklare mål': { name: 'Avklare mål' } } }, ['Go/No-go'])
    expect(planner.throttled).toEqual([])
    expect(board()).toEqual(['Konsept'])
    expect(planner.tasks.map((task) => task.title)).toEqual(['Avklare mål'])
    expect(planner.planDetails).toEqual({ categoryDescriptions: { category1: 'Go/No-go' } })
    expect(planner.taskDetails['task-1']).toEqual({
      description: '',
      checklist: {},
      references: {}
    })
  })

  it('does not wait when Planner has everything in place', async () => {
    await setUpPlan({ Konsept: { 'Avklare mål': { name: 'Avklare mål' } } }, ['Go/No-go'])
    expect(planner.planDetails).toEqual({ categoryDescriptions: { category1: 'Go/No-go' } })
    expect(Object.keys(planner.taskDetails)).toEqual(['task-1'])
    expect(waits).toEqual([])
  })

  it('sends a request again when what was just created is not in place, or has changed since it was read', async () => {
    planner.notReady = [
      ['GET planner/plans/plan-1/details', 404],
      ['PATCH planner/plans/plan-1/details', 412],
      ['GET planner/plans/plan-1/buckets', 404],
      ['POST planner/buckets', 404],
      ['GET planner/buckets/', 404],
      ['POST planner/tasks', 404],
      ['GET planner/tasks/', 404],
      ['PATCH planner/tasks/', 409]
    ]
    await setUpPlan({ Konsept: { 'Avklare mål': { name: 'Avklare mål' } } }, ['Go/No-go'])
    expect(planner.notReady).toEqual([])
    expect(board()).toEqual(['Konsept'])
    expect(planner.tasks.map((task) => task.title)).toEqual(['Avklare mål'])
    expect(planner.planDetails).toEqual({ categoryDescriptions: { category1: 'Go/No-go' } })
    expect(Object.keys(planner.taskDetails)).toEqual(['task-1'])
    // The ETag is read again before each new attempt to write.
    expect(requests('GET planner/tasks/task-1/details')).toHaveLength(3)
    expect(waits).toEqual([0.5, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 1])
  })

  it('gives up on a task whose details never come in place, and goes on with the next', async () => {
    planner.notReady = Array.from({ length: 6 }, () => ['GET planner/tasks/task-1/details', 404])
    await setUpPlan({
      Konsept: { 'Avklare mål': { name: 'Avklare mål' }, 'Velge bane': { name: 'Velge bane' } }
    })
    expect(waits).toEqual([0.5, 1, 2, 4, 8])
    expect(Object.keys(planner.taskDetails)).toEqual(['task-2'])
  })

  it('goes on with the next task when Planner refuses one', async () => {
    planner.refused = ['Avklare mål']
    await setUpPlan({
      Konsept: {
        'Avklare mål': { name: 'Avklare mål', previewType: 'automatic' },
        'Velge bane': { name: 'Velge bane', previewType: 'automatic' }
      }
    })
    // A refusal is final: the request is not sent again.
    expect(requests('POST planner/tasks')).toHaveLength(2)
    expect(planner.tasks.map((task) => task.title)).toEqual(['Velge bane'])
  })

  it('fails the step with its own message when the plan cannot be read', async () => {
    planner.throttled = Array.from({ length: 4 }, () => 'GET groups/')
    await expect(setUpPlan(buckets('Konsept'))).rejects.toMatchObject({
      message: strings.PlannerConfigurationErrorMessage
    })
    expect(planner.plans).toEqual([])
  })
})
