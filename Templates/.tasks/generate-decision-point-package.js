/**
 * Writes the hub templates of the template package for the term set «Fase og beslutningspunkt»,
 * which lives in the hosting repository (prosjektportalen-hosting, `packages/<package>`).
 *
 * The standard phase checklist ties each checkpoint to a term of «Fase» by its id. The new term
 * set has terms of its own, so the package brings a checklist of its own: the same checkpoints,
 * each tied to the phase of the same name in «Fase og beslutningspunkt». The rows are read from
 * the content templates and the term ids from `Taxonomy/Taxonomy.xml`, so a changed checkpoint
 * reaches the package when this is run again (and the package's version is raised there).
 *
 * Usage, in `Templates`:
 *   npm run generate-decision-point-package -- <path to the package's folder>
 *
 * It writes `provisioning/hub-template.json` and `provisioning/hub-template.en-US.json` there.
 * The package's manifest, texts and project template are written by hand in that repository.
 */
const fs = require('fs')
const path = require('path')
const { readTermGroups, readListRows } = require('./pnp-template')

const TERM_SET = 'Fase og beslutningspunkt'
const PHASE_TERM_SET = 'Fase'
const ENGLISH = '1033'

/** What differs between the hub template of a Norwegian hub and that of an English one. */
const LANGUAGES = {
    'nb-NO': {
        file: 'hub-template.json',
        content: 'Content/Portfolio_content.no-NB/Portfolio_content.no-NB.xml',
        checklistUrl: 'Lists/FasesjekklisteV6',
        termLanguage: '1044',
        title: `Fasesjekkliste (${TERM_SET})`,
        description: `Sjekkpunkter per fase for prosjekter som bruker termsettet «${TERM_SET}».`,
        phaseName: 'Fase',
        phaseDescription: 'Nåværende fase',
        sortOrderName: 'Sorteringsrekkefølge',
        viewTitle: 'Alle elementer',
        fullControl: 'Full kontroll',
        read: 'Lese'
    },
    'en-US': {
        file: 'hub-template.en-US.json',
        content: 'Content/Portfolio_content.en-US/Portfolio_content.en-US.xml',
        checklistUrl: 'Lists/PhaseChecklistV6',
        termLanguage: ENGLISH,
        title: `Phase Checklist (${TERM_SET})`,
        description: `Checkpoints per phase for projects that use the term set «${TERM_SET}».`,
        phaseName: 'Phase',
        phaseDescription: 'Enter the current phase of the project.',
        sortOrderName: 'Sort order',
        viewTitle: 'All Items',
        fullControl: 'Full Control',
        read: 'Read'
    }
}

/** The two phase term sets of the taxonomy template. */
function readPhaseTermSets() {
    const [group] = readTermGroups('Taxonomy/Taxonomy.xml')
    const find = name => {
        const termSet = group.termSets.find(termSet => termSet.name === name)
        if (!termSet) throw new Error(`Taxonomy.xml has no term set «${name}»`)
        return termSet
    }
    return { termSet: find(TERM_SET), phaseTermSet: find(PHASE_TERM_SET) }
}

/** A term's label in a language: its name in Norwegian, its English label in English. */
function getLabel(term, termLanguage) {
    if (termLanguage !== ENGLISH) return term.name
    return term.labels.find(({ Language }) => Language === ENGLISH)?.Value ?? term.name
}

/**
 * The standard checkpoints of a language, each tied to the phase of the same name in «Fase og
 * beslutningspunkt». Throws for a checkpoint whose phase the new term set lacks: a checkpoint
 * without a phase is shown under no step of the project.
 */
function buildRows(language) {
    const { content, checklistUrl, termLanguage } = LANGUAGES[language]
    const { termSet, phaseTermSet } = readPhaseTermSets()
    return readListRows(content, checklistUrl).map(row => {
        const [, phaseId] = row.GtProjectPhase.split('|')
        const phase = phaseTermSet.terms.find(({ id }) => id === phaseId)
        if (!phase) throw new Error(`«${row.Title}» is tied to ${phaseId}, not a term of «Fase»`)
        const term = termSet.terms.find(({ name }) => name === phase.name)
        if (!term) throw new Error(`«${TERM_SET}» has no phase «${phase.name}» for «${row.Title}»`)
        return {
            Title: row.Title,
            GtProjectPhase: { termId: term.id, label: getLabel(term, termLanguage) },
            GtSortOrder: Number(row.GtSortOrder)
        }
    })
}

/** The phase column of the checklist: the product's column, bound to the new term set. */
function buildPhaseField({ phaseName, phaseDescription, termLanguage }, termSetId) {
    const value = (prefix, text) =>
        `<Value xmlns:p4="http://www.w3.org/2001/XMLSchema-instance" xmlns:${prefix}="http://www.w3.org/2001/XMLSchema" p4:type="${prefix}:string">${text}</Value>`
    return (
        `<Field Description="${phaseDescription}" DisplayName="${phaseName}" ID="{325543a5-815d-485d-a9a5-e0773ad762e9}" Name="GtProjectPhase" ShowField="Term${termLanguage}" SourceID="{{siteid}}" StaticName="GtProjectPhase" Type="TaxonomyFieldType" WebId="{siteid}">` +
        '<Customization><ArrayOfProperty>' +
        `<Property><Name>SspId</Name>${value('q1', '{sitecollectiontermstoreid}')}</Property>` +
        `<Property><Name>TermSetId</Name>${value('q2', `{${termSetId}}`)}</Property>` +
        '</ArrayOfProperty></Customization></Field>'
    )
}

/**
 * The package's hub template for a language: the checklist as a list of its own on the hub, which
 * the package's list content names as its source. It holds no term set: the package uses the one
 * the installation or the upgrade brought. The list has the phase column as a column of its own,
 * bound to the new term set; the content type «Sjekkpunkt» would bring the column bound to «Fase».
 */
function buildHubTemplate(language) {
    const texts = LANGUAGES[language]
    if (!texts) throw new Error(`No hub template for ${language}`)
    const { termSet } = readPhaseTermSets()
    return {
        Version: '1.0',
        Lists: [
            {
                Title: texts.title,
                Description: texts.description,
                Template: 100,
                ContentTypesEnabled: false,
                RemoveExistingContentTypes: false,
                AdditionalSettings: { EnableVersioning: true, EnableAttachments: false },
                Fields: [buildPhaseField(texts, termSet.id)],
                FieldRefs: [
                    {
                        ID: '0e82c395-9ed9-43f9-871a-208215b18558',
                        Name: 'GtSortOrder',
                        DisplayName: texts.sortOrderName
                    }
                ],
                Views: [
                    {
                        Title: texts.viewTitle,
                        ViewFields: ['GtSortOrder', 'LinkTitle', 'GtProjectPhase', 'Modified', 'Editor'],
                        AdditionalSettings: {
                            RowLimit: 100,
                            Paged: true,
                            ViewQuery: '<OrderBy><FieldRef Name="GtSortOrder" /></OrderBy>',
                            JSLink: 'hierarchytaskslist.js'
                        }
                    }
                ],
                DataRows: {
                    KeyColumn: 'GtSortOrder',
                    UpdateBehavior: 'Skip',
                    Rows: buildRows(language)
                },
                Security: {
                    BreakRoleInheritance: true,
                    CopyRoleAssignments: false,
                    ClearSubscopes: false,
                    RoleAssignments: [
                        { Principal: '{associatedownergroupid}', RoleDefinition: texts.fullControl },
                        { Principal: '{associatedvisitorgroupid}', RoleDefinition: texts.read },
                        { Principal: '{associatedmembergroupid}', RoleDefinition: texts.read }
                    ]
                }
            }
        ]
    }
}

/** Writes the hub template of each language into the package's `provisioning` folder. */
function writeHubTemplates(packageFolder) {
    const folder = path.join(packageFolder, 'provisioning')
    fs.mkdirSync(folder, { recursive: true })
    return Object.entries(LANGUAGES).map(([language, { file }]) => {
        const target = path.join(folder, file)
        fs.writeFileSync(target, JSON.stringify(buildHubTemplate(language), null, 2) + '\n', 'utf8')
        return target
    })
}

if (require.main === module) {
    const [packageFolder] = process.argv.slice(2)
    if (!packageFolder) {
        console.error('Usage: npm run generate-decision-point-package -- <path to the package folder>')
        process.exit(1)
    }
    for (const file of writeHubTemplates(path.resolve(packageFolder))) console.log(`Wrote ${file}`)
}

module.exports = { LANGUAGES, buildHubTemplate, writeHubTemplates }
