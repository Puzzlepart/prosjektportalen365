/**
 * Writes the hub templates of the template package for the term set «Fase og beslutningspunkt»,
 * which lives in the hosting repository (prosjektportalen-hosting, `packages/<package>`).
 *
 * The standard phase checklist ties each checkpoint to a term of «Fase» by its id. The new term
 * set has terms of its own, so the package brings a checklist of its own: the same checkpoints,
 * each tied to the phase of the same name in «Fase og beslutningspunkt». It also brings the
 * standard Planner tasks, with one task more per decision point: the decision itself, in the bucket
 * of the phase it closes and labelled as a decision point. It is the last row of its bucket, so the
 * setup makes it last, and Planner's board, which shows the newest task first, shows it on top.
 * The rows are read from the content templates, and the term ids and the decision points' texts
 * from `Taxonomy/Taxonomy.xml`, so a changed checkpoint or task reaches the package when this is
 * run again (and the package's version is raised there).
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
/** The hub's content type «Planneroppgave», which the standard Planner task list binds too. */
const PLANNER_TASK_CONTENT_TYPE = '0x01000F43B5C9E86B4D7D9808100EC27E844A'

/** What differs between the hub template of a Norwegian hub and that of an English one. */
const LANGUAGES = {
    'nb-NO': {
        file: 'hub-template.json',
        content: 'Content/Portfolio_content.no-NB/Portfolio_content.no-NB.xml',
        checklistUrl: 'Lists/FasesjekklisteV6',
        plannerUrl: 'Lists/PlanneroppgaverV6',
        termLanguage: '1044',
        subText: 'PhaseSubText',
        phaseText: 'PhaseDescription',
        title: `Fasesjekkliste (${TERM_SET})`,
        description: `Sjekkpunkter per fase for prosjekter som bruker termsettet «${TERM_SET}».`,
        plannerTitle: `Planneroppgaver (${TERM_SET})`,
        plannerDescription: `Standardoppgaver per fase, med en oppgave for hvert beslutningspunkt, for prosjekter som bruker termsettet «${TERM_SET}».`,
        decisionLabel: 'Beslutningspunkt',
        decisionChecklist: [
            'Legg frem beslutningsgrunnlaget for den som skal beslutte',
            'Gjennomfør beslutningsmøtet',
            'Dokumenter beslutningen og forutsetningene',
            'Endre fase i Prosjektportalen'
        ],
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
        plannerUrl: 'Lists/PlannerTasksV6',
        termLanguage: ENGLISH,
        subText: 'PhaseSubText_en-us',
        phaseText: 'PhaseDescription_en-us',
        title: `Phase Checklist (${TERM_SET})`,
        description: `Checkpoints per phase for projects that use the term set «${TERM_SET}».`,
        plannerTitle: `Planner Tasks (${TERM_SET})`,
        plannerDescription: `Standard tasks per phase, with a task for each decision point, for projects that use the term set «${TERM_SET}».`,
        decisionLabel: 'Decision point',
        decisionChecklist: [
            'Present the basis for the decision to those who decide',
            'Hold the decision meeting',
            'Document the decision and its conditions',
            'Change the phase in Prosjektportalen'
        ],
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

/**
 * The task of each decision point: the decision itself, named and described as the term set names
 * and describes the step, in the bucket of the phase before it. Its sort order puts it after that
 * phase's last standard task, which Planner's board turns into the top of the bucket.
 */
function buildDecisionTasks(language, standardTasks) {
    const texts = LANGUAGES[language]
    const { termSet } = readPhaseTermSets()
    const steps = [...termSet.terms].sort((a, b) => Number(a.order) - Number(b.order))
    return steps.flatMap((term, index) => {
        if (term.properties.DecisionPoint !== 'true') return []
        const phase = steps
            .slice(0, index)
            .reverse()
            .find(({ properties }) => properties.DecisionPoint !== 'true')
        if (!phase) throw new Error(`${term.name} has no phase before it`)
        const bucket = getLabel(phase, texts.termLanguage)
        const tasksOfPhase = standardTasks.filter(({ GtCategory }) => GtCategory === bucket)
        if (tasksOfPhase.length === 0) throw new Error(`No standard task has the bucket «${bucket}»`)
        return [
            {
                Title: `${getLabel(term, texts.termLanguage)}: ${term.properties[texts.subText]}`,
                GtDescription: term.properties[texts.phaseText],
                GtCategory: bucket,
                GtSortOrder: Math.max(...tasksOfPhase.map(({ GtSortOrder }) => GtSortOrder)) + 50,
                GtChecklist: texts.decisionChecklist.join(';'),
                GtPlannerTags: texts.decisionLabel
            }
        ]
    })
}

/** The standard Planner tasks of a language with the decision points' tasks among them, in order. */
function buildTasks(language) {
    const { content, plannerUrl } = LANGUAGES[language]
    const standardTasks = readListRows(content, plannerUrl).map(row => ({
        ...row,
        GtSortOrder: Number(row.GtSortOrder)
    }))
    const tasks = [...standardTasks, ...buildDecisionTasks(language, standardTasks)].sort(
        (a, b) => a.GtSortOrder - b.GtSortOrder
    )
    const keys = tasks.map(({ GtSortOrder }) => GtSortOrder)
    if (new Set(keys).size !== keys.length) throw new Error('Two Planner tasks share a sort order')
    return tasks
}

/** The role assignments of the standard hub lists that only the hub's owners change. */
function buildSecurity({ fullControl, read }) {
    return {
        BreakRoleInheritance: true,
        CopyRoleAssignments: false,
        ClearSubscopes: false,
        RoleAssignments: [
            { Principal: '{associatedownergroupid}', RoleDefinition: fullControl },
            { Principal: '{associatedvisitorgroupid}', RoleDefinition: read },
            { Principal: '{associatedmembergroupid}', RoleDefinition: read }
        ]
    }
}

/**
 * The package's Planner task list on the hub, with the product's content type for a task as its
 * only one. With the list's own «Element» left beside it, that one stays the default: the rows
 * become elements, and their form on the hub shows the title alone.
 */
function buildPlannerList(language) {
    const texts = LANGUAGES[language]
    return {
        Title: texts.plannerTitle,
        Description: texts.plannerDescription,
        Template: 100,
        ContentTypesEnabled: true,
        RemoveExistingContentTypes: true,
        ContentTypeBindings: [{ ContentTypeID: PLANNER_TASK_CONTENT_TYPE }],
        AdditionalSettings: { EnableVersioning: true, EnableAttachments: false },
        Views: [
            {
                Title: texts.viewTitle,
                ViewFields: [
                    'GtSortOrder',
                    'Title',
                    'GtDescription',
                    'GtCategory',
                    'GtChecklist',
                    'GtPlannerTags',
                    'GtAttachments',
                    'GtPlannerPreviewType',
                    'Modified'
                ],
                AdditionalSettings: {
                    RowLimit: 100,
                    Paged: true,
                    ViewQuery: '<OrderBy><FieldRef Name="ID" Ascending="TRUE" /></OrderBy>',
                    JSLink: 'clienttemplates.js'
                }
            }
        ],
        DataRows: { KeyColumn: 'GtSortOrder', UpdateBehavior: 'Skip', Rows: buildTasks(language) },
        Security: buildSecurity(texts)
    }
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
 * The package's hub template for a language: the checklist and the Planner tasks as lists of their
 * own on the hub, which the package's list content names as its sources. It holds no term set: the
 * package uses the one the installation or the upgrade brought. The checklist has the phase column
 * as a column of its own, bound to the new term set; the content type «Sjekkpunkt» would bring the
 * column bound to «Fase».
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
                Security: buildSecurity(texts)
            },
            buildPlannerList(language)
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
