/**
 * Tests for the phase term sets of `Taxonomy/Taxonomy.xml`. «Fase og beslutningspunkt» has terms
 * of its own, so a phase's labels and texts are written three times: in «Fase», in the new term
 * set, and in the upgrade template that brings the new term set to existing installations. These
 * tests keep the copies alike, and the new term set in the shape the phase selector reads. Run
 * with `npm test` in `Templates`.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const xml2js = require('xml2js')

const TERM_SET = 'Fase og beslutningspunkt'
const DECISION_POINTS = ['BP1', 'BP2', 'BP3', 'BP4', 'BP5', 'BP6']
const STEPS = [
    'Idé', 'BP1', 'Konsept', 'BP2', 'Planlegge', 'BP3', 'Gjennomføre', 'BP4', 'Avslutte', 'BP5',
    'Realisere', 'BP6', 'Flere faser'
]

/** The term groups of a PnP template, each term set as plain values. */
function readTermGroups(file) {
    let parsed
    new xml2js.Parser({ async: false }).parseString(
        fs.readFileSync(path.join(__dirname, '..', file), 'utf8'),
        (error, result) => {
            if (error) throw error
            parsed = result
        }
    )
    const template = parsed['pnp:Provisioning']['pnp:Templates'][0]['pnp:ProvisioningTemplate'][0]
    return template['pnp:TermGroups'][0]['pnp:TermGroup'].map(group => ({
        id: group.$.ID,
        name: group.$.Name,
        termSets: group['pnp:TermSets'][0]['pnp:TermSet'].map(termSet => ({
            id: termSet.$.ID,
            name: termSet.$.Name,
            description: termSet.$.Description,
            terms: termSet['pnp:Terms'][0]['pnp:Term'].map(term => ({
                id: term.$.ID,
                sourceTermId: term.$.SourceTermId,
                name: term.$.Name,
                order: term.$.CustomSortOrder,
                labels: (term['pnp:Labels']?.[0]['pnp:Label'] ?? []).map(label => label.$),
                properties: Object.fromEntries(
                    (term['pnp:LocalCustomProperties']?.[0]['pnp:Property'] ?? []).map(property => [
                        property.$.Key,
                        property.$.Value
                    ])
                )
            }))
        }))
    }))
}

const [taxonomyGroup] = readTermGroups('Taxonomy/Taxonomy.xml')
const termSet = taxonomyGroup.termSets.find(({ name }) => name === TERM_SET)
const phaseTermSet = taxonomyGroup.termSets.find(({ name }) => name === 'Fase')

test('the upgrade template brings the term set as a new installation gets it', () => {
    const groups = readTermGroups('Upgrade/1.16.0/1.16.0.xml')
    assert.equal(groups.length, 1)
    assert.equal(groups[0].id, taxonomyGroup.id)
    assert.equal(groups[0].name, taxonomyGroup.name)
    assert.deepEqual(groups[0].termSets, [termSet])
})

test('the upgrade step looks for the term set the templates make', () => {
    const script = fs.readFileSync(
        path.join(__dirname, '..', '..', 'Install', 'Scripts', 'PreInstallUpgrade.ps1'),
        'utf8'
    )
    assert.ok(script.includes(`Test-TermSetExists -Id "${termSet.id}"`))
})

test('the steps come in order, with a decision point after each phase', () => {
    const inOrder = [...termSet.terms].sort((a, b) => Number(a.order) - Number(b.order))
    assert.deepEqual(inOrder.map(({ name }) => name), STEPS)
    assert.deepEqual(inOrder.map(({ order }) => Number(order)), STEPS.map((_, index) => index + 1))
})

test('a phase carries the labels and the texts it has in «Fase»', () => {
    const phases = termSet.terms.filter(({ name }) => !DECISION_POINTS.includes(name))
    assert.equal(phases.length, phaseTermSet.terms.length)
    for (const phase of phases) {
        const original = phaseTermSet.terms.find(({ name }) => name === phase.name)
        assert.ok(original, `${phase.name} is not a phase of «Fase»`)
        assert.deepEqual(phase.labels, original.labels, phase.name)
        assert.deepEqual(phase.properties, original.properties, phase.name)
    }
})

test('the decision points, and only they, are marked', () => {
    for (const term of termSet.terms) {
        const isDecisionPoint = DECISION_POINTS.includes(term.name)
        assert.equal(term.properties.DecisionPoint, isDecisionPoint ? 'true' : undefined, term.name)
        if (!isDecisionPoint) continue
        for (const key of ['PhaseSubText', 'PhaseSubText_en-us', 'PhaseDescription', 'PhaseDescription_en-us']) {
            assert.ok(term.properties[key]?.trim(), `${term.name} lacks ${key}`)
        }
        assert.equal(term.labels.length, 1, term.name)
    }
})

test('the front page hides the idea phase, its decision point and «Flere faser»', () => {
    const hidden = termSet.terms
        .filter(({ properties }) => properties.ShowOnFrontpage === 'false')
        .map(({ name }) => name)
    assert.deepEqual(hidden.sort(), ['BP1', 'Flere faser', 'Idé'])
    for (const { name, properties } of termSet.terms) {
        assert.match(properties.ShowOnFrontpage, /^(true|false)$/, name)
    }
})

test('no term shares its id with another term of the template', () => {
    // The template engine looks a term up by its id in the whole term store, not in its term set.
    const ids = taxonomyGroup.termSets.flatMap(({ terms }) => terms.map(({ id }) => id))
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(!ids.includes(termSet.id))
    for (const term of termSet.terms) {
        assert.equal(term.sourceTermId, term.id, term.name)
    }
})
