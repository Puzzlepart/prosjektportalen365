import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { before, describe, it } from 'node:test'
import type {
  IListReadOptions,
  IListReadSources
} from 'pp365-shared-library/lib/data/listData/types.js'
import type { PortalDataService } from 'pp365-shared-library/lib/services/PortalDataService/index.js'
import { env, skipReason } from '../src/env.ts'
import { listData, portalDataService } from '../src/library.ts'
import type { ISite } from '../src/sites.ts'
import { connect } from '../src/sites.ts'

const require = createRequire(import.meta.url)
const resources = require('SharedResources') as Record<string, string>

/** The title of every idea this suite adds, to find what an interrupted run left behind. */
const TITLE_PREFIX = 'Integrasjonstest idé'

/** The five criteria of the scoring: an idea is fully scored when all five are set (D12). */
const CRITERIA = [
  'GtIdeaStrategicValue',
  'GtIdeaQualityBenefit',
  'GtIdeaEconomicBenefit',
  'GtIdeaOperationalNeed',
  'GtIdeaRisk'
]

/**
 * The fields the idea module asks for as it reads its list: the recommendation and the decision,
 * which the list's forms hide, and the score and the priority, which SharePoint computes, get a
 * column all the same (`alwaysShowFields`).
 */
const MODULE_FIELDS = [
  'Title',
  'GtIdeaReporter',
  'GtIdeaRecommendation',
  'GtIdeaRecommendationComment',
  'GtIdeaDecision',
  ...CRITERIA,
  'GtIdeaManualScore',
  'GtIdeaScore',
  'GtIdeaPriority',
  'Created',
  'Author'
]

/** The read's columns for those fields, which neither the forms nor a write give. */
const HIDDEN_OR_COMPUTED = ['GtIdeaRecommendation', 'GtIdeaScore', 'GtIdeaPriority', 'Created']

/**
 * A priority as the read gives it, without the sorting character SharePoint keeps in front of it
 * (U+2000 to U+2006, which `trim` removes).
 *
 * @param value The priority's value
 */
const priorityOf = (value: unknown) => String(value ?? '').trim()

/**
 * A score as the read gives it: SharePoint sends a calculated number as text («8.00000000000000»).
 *
 * @param value The score's value
 */
const scoreOf = (value: unknown) => Number.parseFloat(String(value ?? '0'))

/**
 * The idea list on the hub, as the idea module reads it through the shared list read: a row the
 * test adds, with the module's fields, a person and a recommendation, and the score and priority
 * SharePoint computes with the formulas `PostInstall.ps1` writes, at every limit D11 names and
 * with a criterion not set (D12). Writes only ideas this suite adds, deleted in `finally`.
 */
describe(
  "the hub's idea list, read as the idea module reads it",
  { skip: skipReason('hubUrl') },
  () => {
    let hub: ISite
    let portal: PortalDataService
    let listTitle: string
    let listExists = false

    before(async () => {
      hub = await connect(env.hubUrl!)
      const { PortalDataService } = portalDataService()
      portal = await new PortalDataService().configure({ spfxContext: hub.context, url: hub.url })
      listTitle = resources.Lists_Ideas_Title
      listExists = await portal.web.lists
        .getByTitle(listTitle)
        .select('Id')()
        .then(
          () => true,
          () => false
        )
      if (listExists) await removeLeftovers()
    })

    /** The idea list's items. */
    const items = () => portal.web.lists.getByTitle(listTitle).items

    /** Deletes the ideas an interrupted run of this suite left behind, by their title. */
    async function removeLeftovers() {
      const leftovers = await items()
        .select('Id')
        .filter(`startswith(Title,'${TITLE_PREFIX}')`)
        .top(100)<{ Id: number }[]>()
      for (const { Id } of leftovers) await items().getById(Id).delete()
    }

    /**
     * Whether the hub has the idea list. It comes with the template, so a run that applied the
     * templates fails without it; another skips, naming why.
     */
    function hasList(t: { skip: (message: string) => void }) {
      if (listExists) return true
      if (env.templatesApplied) {
        assert.fail(`the hub has no «${listTitle}», which the template creates`)
      }
      t.skip(
        `the hub has no «${listTitle}»: the run applied no templates (INTEGRATION_TEMPLATES_APPLIED is not true)`
      )
      return false
    }

    /** How the idea module reads its list (`ideaData.ts`), and from where. */
    function readArguments(): [IListReadOptions, IListReadSources] {
      return [
        {
          listName: listTitle,
          useProjectContentColumnNames: false,
          alwaysShowFields: MODULE_FIELDS
        },
        { web: portal.web, portalDataService: portal, termStoreWeb: portal.web }
      ]
    }

    /** A choice field's choices, in the list's order. */
    async function choicesOf(fieldName: string) {
      const { Choices } = await portal.web.lists
        .getByTitle(listTitle)
        .fields.getByInternalNameOrTitle(fieldName)
        .select('Choices')<{ Choices: string[] }>()
      assert.ok(Choices.length > 0, `${fieldName} has no choices`)
      return Choices
    }

    /** Adds an idea, and gives its id. */
    async function addIdea(values: Record<string, unknown>) {
      const added: { Id: number } = await items().add({
        Title: `${TITLE_PREFIX} ${Date.now()}`,
        GtIdeaBackground: 'Skrevet av integrasjonstesten',
        ...values
      })
      assert.ok(added.Id > 0, 'the idea has no id')
      return added.Id
    }

    it("gives an idea the test adds a column for each of the module's fields, hidden and computed ones too, and its people by name", async (t) => {
      if (!hasList(t)) return
      const email = hub.context.pageContext.user.email
      const reporter = email ? await portal.web.ensureUser(email) : undefined
      if (!reporter) t.diagnostic('no reporter to set: INTEGRATION_USER is not set')
      const [recommendation] = await choicesOf('GtIdeaRecommendation')
      let id: number | undefined
      try {
        id = await addIdea({
          GtIdeaRecommendation: recommendation,
          GtIdeaRecommendationComment: 'Anbefalt av integrasjonstesten',
          ...(reporter ? { GtIdeaReporterId: reporter.Id } : {})
        })
        const { fetchListData } = listData()
        const data = await fetchListData(...readArguments())
        assert.equal(data.listTitle, listTitle)
        const columns = data.listColumns.map((column) => column.fieldName)
        for (const field of HIDDEN_OR_COMPUTED) {
          assert.ok(
            columns.includes(field),
            `the read gives ${field} no column: ${columns.join(', ')}`
          )
        }
        const row = data.listItems.find((item) => item.Id === id)
        assert.ok(row, `the read has no row ${id}`)
        assert.match(String(row.Title), new RegExp(`^${TITLE_PREFIX} `))
        assert.equal(row.GtIdeaRecommendation, recommendation)
        if (reporter) assert.equal(row.GtIdeaReporter, reporter.Title)
        // Nothing scored: the score's operands are 0, and the priority waits for all five (D12).
        assert.equal(scoreOf(row.GtIdeaScore), 0)
        assert.equal(priorityOf(row.GtIdeaPriority), 'Ikke satt')
      } finally {
        if (id) await items().getById(id).delete()
      }
    })

    it('computes the score and the priority at every limit, and «Ikke satt» while a criterion is not set (D11, D12)', async (t) => {
      if (!hasList(t)) return
      const levels = await Promise.all(CRITERIA.map((field) => choicesOf(field)))
      // Every criterion at its first level counts 1 (the formula takes a level's first digit), so
      // the five give 5, and the adjustment takes the score to each side of each limit.
      const lowest = Object.fromEntries(CRITERIA.map((field, index) => [field, levels[index][0]]))
      const highest = Object.fromEntries(
        CRITERIA.map((field, index) => [field, levels[index][levels[index].length - 1]])
      )
      const { fetchSingleItem } = listData()
      const [options, sources] = readArguments()
      const read = async (itemId: number) => {
        const row = await fetchSingleItem(options, sources, itemId)
        return { score: scoreOf(row.GtIdeaScore), priority: priorityOf(row.GtIdeaPriority) }
      }
      let id: number | undefined
      try {
        id = await addIdea({
          [CRITERIA[0]]: levels[0][0],
          [CRITERIA[1]]: levels[1][0]
        })
        assert.equal((await read(id)).priority, 'Ikke satt', 'two of five scored')

        const limits: Array<[number, number, string]> = [
          [3, 8, 'Skal ikke ha'],
          [4, 9, 'Kan ha'],
          [11, 16, 'Kan ha'],
          [12, 17, 'Bør ha'],
          [17, 22, 'Bør ha'],
          [18, 23, 'Må ha']
        ]
        for (const [adjustment, score, priority] of limits) {
          await items()
            .getById(id)
            .update({ ...lowest, GtIdeaManualScore: adjustment })
          assert.deepEqual(await read(id), { score, priority }, `adjusted by ${adjustment}`)
        }

        // Every criterion at its last level: 5 each.
        await items()
          .getById(id)
          .update({ ...highest, GtIdeaManualScore: 0 })
        assert.deepEqual(await read(id), { score: 25, priority: 'Må ha' }, 'the highest levels')
      } finally {
        if (id) await items().getById(id).delete()
      }
    })
  }
)
