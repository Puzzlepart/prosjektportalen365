/**
 * Tests for the hub templates `generate-decision-point-package.js` writes for the template package
 * of «Fase og beslutningspunkt»: the standard phase checklist once more, each checkpoint tied to
 * the phase of the same name in the new term set, and the standard Planner tasks with a task more
 * for each decision point. Run with `npm test` in `Templates`.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { readTermGroups, readListRows } = require('./pnp-template')
const { LANGUAGES, buildHubTemplate } = require('./generate-decision-point-package')

const DECISION_POINTS = ['BP1', 'BP2', 'BP3', 'BP4', 'BP5', 'BP6']

const [taxonomyGroup] = readTermGroups('Taxonomy/Taxonomy.xml')
const termSet = taxonomyGroup.termSets.find(({ name }) => name === 'Fase og beslutningspunkt')
const phaseTermSet = taxonomyGroup.termSets.find(({ name }) => name === 'Fase')

const steps = [...termSet.terms].sort((a, b) => Number(a.order) - Number(b.order))

/** The content type the hub's standard Planner task list binds, as its only one. */
const [, standardContentType] = fs
    .readFileSync(path.join(__dirname, '../Portfolio/Objects/Lists/Planneroppgaverv6.xml'), 'utf8')
    .match(/<pnp:ContentTypeBinding ContentTypeID="([^"]+)"/)

for (const [language, texts] of Object.entries(LANGUAGES)) {
    const { content, checklistUrl, plannerUrl } = texts
    const template = buildHubTemplate(language)
    const [checklist, plannerList] = template.Lists
    const rows = checklist.DataRows.Rows
    const standardRows = readListRows(content, checklistUrl)
    const tasks = plannerList.DataRows.Rows
    const standardTasks = readListRows(content, plannerUrl)
    const decisionTasks = tasks.filter(({ GtPlannerTags }) => GtPlannerTags)
    const english = language === 'en-US'
    const label = term => (english ? term.labels[0].Value : term.name)

    test(`${language}: the checklist holds the standard checkpoints, in their order`, () => {
        assert.equal(rows.length, 63)
        assert.deepEqual(
            rows.map(({ Title, GtSortOrder }) => [Title, GtSortOrder]),
            standardRows.map(({ Title, GtSortOrder }) => [Title, Number(GtSortOrder)])
        )
    })

    test(`${language}: a checkpoint is tied to the phase of the same name in the new term set`, () => {
        rows.forEach((row, index) => {
            const [standardLabel, standardId] = standardRows[index].GtProjectPhase.split('|')
            const standardPhase = phaseTermSet.terms.find(({ id }) => id === standardId)
            const phase = termSet.terms.find(({ id }) => id === row.GtProjectPhase.termId)
            assert.ok(phase, `${row.Title} is tied to no term of the new term set`)
            assert.equal(phase.name, standardPhase.name, row.Title)
            assert.equal(row.GtProjectPhase.label, standardLabel, row.Title)
            assert.ok(!DECISION_POINTS.includes(phase.name), row.Title)
        })
    })

    test(`${language}: no checkpoint is tied to a term of «Fase»`, () => {
        const phaseIds = phaseTermSet.terms.map(({ id }) => id)
        for (const row of rows) assert.ok(!phaseIds.includes(row.GtProjectPhase.termId), row.Title)
    })

    test(`${language}: the key of the rows is on every row, and differs from row to row`, () => {
        const keys = rows.map(row => row[checklist.DataRows.KeyColumn])
        assert.ok(keys.every(key => Number.isInteger(key)))
        assert.equal(new Set(keys).size, keys.length)
    })

    test(`${language}: the phase column is the list's own, bound to the new term set`, () => {
        assert.equal(checklist.ContentTypesEnabled, false)
        assert.equal(checklist.ContentTypeBindings, undefined)
        const [field] = checklist.Fields
        assert.match(field, /Name="GtProjectPhase"/)
        assert.ok(field.includes(`<Name>TermSetId</Name>`))
        assert.ok(field.includes(`{${termSet.id}}`))
        assert.ok(!field.includes(phaseTermSet.id))
    })

    test(`${language}: the template brings no term set`, () => {
        assert.deepEqual(Object.keys(template), ['Version', 'Lists'])
        assert.equal(template.Lists.length, 2)
    })

    test(`${language}: the Planner list has the standard list's content type as its only one`, () => {
        assert.equal(plannerList.ContentTypesEnabled, true)
        assert.equal(plannerList.RemoveExistingContentTypes, true)
        assert.deepEqual(plannerList.ContentTypeBindings, [
            { ContentTypeID: standardContentType }
        ])
    })

    test(`${language}: the Planner tasks hold every standard task as it is`, () => {
        assert.equal(standardTasks.length, 26)
        assert.deepEqual(
            tasks.filter(({ GtPlannerTags }) => !GtPlannerTags),
            standardTasks.map(task => ({ ...task, GtSortOrder: Number(task.GtSortOrder) }))
        )
    })

    test(`${language}: each decision point has one task, named and described as its term`, () => {
        const decisionPoints = steps.filter(({ name }) => DECISION_POINTS.includes(name))
        assert.equal(decisionTasks.length, decisionPoints.length)
        decisionPoints.forEach((term, index) => {
            const task = decisionTasks[index]
            const suffix = english ? '_en-us' : ''
            assert.equal(task.Title, `${label(term)}: ${term.properties[`PhaseSubText${suffix}`]}`)
            assert.equal(task.GtDescription, term.properties[`PhaseDescription${suffix}`])
            assert.equal(task.GtPlannerTags, texts.decisionLabel)
        })
    })

    // The last row of its bucket is the task made last, which Planner's board shows first.
    test(`${language}: a decision point's task is the last row of the phase before it`, () => {
        for (const task of decisionTasks) {
            const name = task.Title.split(':')[0]
            const index = steps.findIndex(term => label(term) === name)
            assert.equal(task.GtCategory, label(steps[index - 1]), task.Title)
            const ofBucket = tasks.filter(({ GtCategory }) => GtCategory === task.GtCategory)
            assert.equal(ofBucket.at(-1), task, task.Title)
            assert.ok(ofBucket.length > 1, task.Title)
        }
    })

    test(`${language}: the tasks come in order, each with a key and a bucket of its own tasks`, () => {
        const keys = tasks.map(row => row[plannerList.DataRows.KeyColumn])
        assert.deepEqual(keys, [...keys].sort((a, b) => a - b))
        assert.equal(new Set(keys).size, keys.length)
        const titles = tasks.map(({ GtCategory, Title }) => `${GtCategory}|${Title}`)
        assert.equal(new Set(titles).size, titles.length)
    })

    test(`${language}: a task's checklist is within what Planner takes`, () => {
        for (const task of decisionTasks) {
            const items = task.GtChecklist.split(';')
            assert.ok(items.length > 0 && items.length <= 20, task.Title)
            assert.ok(items.every(item => item.trim() && item.length <= 100), task.Title)
        }
    })
}

test('both languages have a task at the same places, a decision point\'s among them', () => {
    const shape = language =>
        buildHubTemplate(language).Lists[1].DataRows.Rows.map(task => [
            task.GtSortOrder,
            Boolean(task.GtPlannerTags)
        ])
    assert.deepEqual(shape('en-US'), shape('nb-NO'))
})

test('both languages tie a checkpoint to the same term', () => {
    const terms = language =>
        buildHubTemplate(language).Lists[0].DataRows.Rows.map(row => [
            row.GtSortOrder,
            row.GtProjectPhase.termId
        ])
    assert.deepEqual(terms('en-US'), terms('nb-NO'))
})
