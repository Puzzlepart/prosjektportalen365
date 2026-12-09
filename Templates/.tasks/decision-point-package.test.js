/**
 * Tests for the hub templates `generate-decision-point-package.js` writes for the template package
 * of «Fase og beslutningspunkt»: the standard phase checklist once more, each checkpoint tied to
 * the phase of the same name in the new term set. Run with `npm test` in `Templates`.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readTermGroups, readListRows } = require('./pnp-template')
const { LANGUAGES, buildHubTemplate } = require('./generate-decision-point-package')

const DECISION_POINTS = ['BP1', 'BP2', 'BP3', 'BP4', 'BP5', 'BP6']

const [taxonomyGroup] = readTermGroups('Taxonomy/Taxonomy.xml')
const termSet = taxonomyGroup.termSets.find(({ name }) => name === 'Fase og beslutningspunkt')
const phaseTermSet = taxonomyGroup.termSets.find(({ name }) => name === 'Fase')

for (const [language, { content, checklistUrl }] of Object.entries(LANGUAGES)) {
    const template = buildHubTemplate(language)
    const [checklist] = template.Lists
    const rows = checklist.DataRows.Rows
    const standardRows = readListRows(content, checklistUrl)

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
        assert.equal(template.Lists.length, 1)
    })
}

test('both languages tie a checkpoint to the same term', () => {
    const terms = language =>
        buildHubTemplate(language).Lists[0].DataRows.Rows.map(row => [
            row.GtSortOrder,
            row.GtProjectPhase.termId
        ])
    assert.deepEqual(terms('en-US'), terms('nb-NO'))
})
