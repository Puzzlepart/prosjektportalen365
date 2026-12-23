import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { render, RenderResult } from '@testing-library/react'
import { IdeaConfigurationModel } from 'models'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import * as React from 'react'
import { IdeaModule } from '../IdeaModule'
import { PROCESSING_FORM_FIELDS, REGISTRATION_FIELDS, SCORING_CRITERIA } from '../ideaFlow'
import { form, itemActions } from './standIns'

/**
 * The idea module's tests' fixtures: the hub, its processes, «Ideer» with its ideas, columns and
 * fields (the scoring's among them), the data adapter, and the module as the web part renders it.
 */
export const HUB = 'https://contoso.sharepoint.com/sites/pp365'

/** The signed-in user, as the page names them; their id on the hub is 7. */
export const USER = { displayName: 'Kari Nordmann', email: 'kari@contoso.com' }

export const CHOICES = {
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Anbefalt' },
    consideration: { choice: 'Vurder', recommendation: 'Under vurdering' },
    reject: { choice: 'Avvis', recommendation: 'Avslått' }
  }),
  GtIdeaProcessingChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Godkjent' },
    consideration: { choice: 'Vurder', recommendation: 'Til vurdering' },
    reject: { choice: 'Avvis', recommendation: 'Ikke godkjent' }
  })
}

/**
 * A process on one list.
 *
 * @param id The process's id
 * @param title The process's title
 * @param list The idea list
 */
export function processOn(id: number, title: string, list: string) {
  return new IdeaConfigurationModel({
    Id: id,
    Title: title,
    GtIdeaRegistrationList: list,
    ...CHOICES
  } as any)
}

/** The process on «Ideer», as a fresh installation has it. */
export const STANDARD = processOn(1, 'Standard', 'Ideer')

/** A second process, on a list made by hand. */
export const OTHER = processOn(4, 'Digitalisering', 'Digitaliseringsideer')

/**
 * A process whose ideas are still in the old lists.
 *
 * @param title The process's title
 */
export function pairNamed(title: string) {
  return new IdeaConfigurationModel({
    Id: 2,
    Title: title,
    GtIdeaRegistrationList: 'Idéregistrering',
    GtIdeaProcessingList: 'Idébehandling',
    ...CHOICES
  } as any)
}

export const PAIR = pairNamed('Gammel prosess')

/** The columns of «Ideer» the ideas below fill, as the shared list read names them. */
export const COLUMNS = [
  ['Title', 'Tittel'],
  ['GtIdeaBackground', 'Bakgrunn'],
  ['GtIdeaReporter', 'Innmelder'],
  ['Created', 'Opprettet'],
  ['Modified', 'Endret'],
  ['GtIdeaRecommendation', 'Anbefaling'],
  ['GtIdeaRecommendationComment', 'Kommentar til anbefaling'],
  ['GtIdeaOwner', 'Idéeier'],
  ['GtIdeaDecision', 'Beslutning'],
  ['GtIdeaScore', 'Score'],
  ['GtIdeaPriority', 'Prioritering'],
  ['GtIdeaStrategicNumber', 'Strategisk verdi (tall)']
].map(([fieldName, name]) => ({ key: fieldName, fieldName, name, dataType: 'text' }))

/** The five criteria's names, as the list names their fields. */
export const CRITERION_NAMES = [
  'Strategisk verdi',
  'Kvalitativ nyttevirkning',
  'Økonomisk nyttevirkning',
  'Operasjonelt behov',
  'Risiko'
]

/**
 * A criterion's level, as its field's choices word it: the number first.
 *
 * @param index The criterion's place among the five
 * @param number The level's number
 */
export const levelOf = (index: number, number: number) =>
  `${number}=${CRITERION_NAMES[index]} nivå ${number}`

/**
 * The priority's formula as SharePoint gives it in the field's schema: the fields' internal names,
 * escaped, in the shape the install script writes (D11, D12).
 */
export const PRIORITY_SCHEMA =
  '<Field Type="Calculated" Name="GtIdeaPriority"><Formula>=IF(OR(ISBLANK(GtIdeaStrategicValue),' +
  'ISBLANK(GtIdeaQualityBenefit),ISBLANK(GtIdeaEconomicBenefit),ISBLANK(GtIdeaOperationalNeed),' +
  'ISBLANK(GtIdeaRisk)),&quot;\u2006Ikke satt&quot;,IF(GtIdeaScore&gt;22,&quot;\u2000Må ha&quot;,' +
  'IF(GtIdeaScore&gt;16,&quot;\u2001Bør ha&quot;,IF(GtIdeaScore&gt;8,&quot;\u2002Kan ha&quot;,' +
  '&quot;\u2003Skal ikke ha&quot;))))</Formula></Field>'

/** A scoring of all five criteria, 5, 4, 4, 3 and 3: 19, «Bør ha». */
export const SCORED = Object.fromEntries(
  SCORING_CRITERIA.map((fieldName, index) => [fieldName, levelOf(index, [5, 4, 4, 3, 3][index])])
)

/**
 * «Ideer»: one idea the user registered, one recommended and under consideration for a decision,
 * and one approved without project data. The default view shows six of the columns.
 */
export const LIST = {
  listItems: [
    {
      Id: 1,
      Title: 'Sykkelparkering',
      GtIdeaBackground: 'Sykler står ute i regnet',
      AuthorId: 7,
      Created: '2026-12-01',
      Modified: '2026-12-04'
    },
    {
      Id: 2,
      Title: 'Solceller på taket',
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaRecommendationComment: 'Sparer strøm',
      GtIdeaOwner: 'Kari Nordmann',
      GtIdeaDecision: 'Til vurdering',
      Created: '2026-12-03'
    },
    {
      Id: 3,
      Title: 'Grønt tak',
      GtIdeaRecommendation: 'Anbefalt',
      GtIdeaDecision: 'Godkjent',
      ...SCORED,
      GtIdeaScore: 19,
      GtIdeaPriority: '\u2001Bør ha',
      Created: '2026-12-02'
    }
  ],
  listColumns: COLUMNS,
  listId: 'list-1',
  // The form's fields, as the list read gives them, the content type's requirement marked.
  fields: [
    ...[...REGISTRATION_FIELDS, ...PROCESSING_FORM_FIELDS].map((internalName) => ({
      internalName,
      required: ['Title', 'GtIdeaBackground'].includes(internalName)
    })),
    // The criteria with their levels, and the priority with its formula.
    ...SCORING_CRITERIA.map((internalName, index) => ({
      internalName,
      displayName: CRITERION_NAMES[index],
      choices: [1, 2, 3, 4, 5].map((number) => levelOf(index, number))
    })),
    { internalName: 'GtIdeaPriority', SchemaXml: PRIORITY_SCHEMA }
  ],
  viewFieldNames: [
    'Title',
    'GtIdeaReporter',
    'Created',
    'GtIdeaRecommendation',
    'GtIdeaOwner',
    'GtIdeaDecision'
  ]
}

/** The second process's list: one idea. */
export const OTHER_LIST = { ...LIST, listItems: [{ Id: 1, Title: 'Digital søknad' }] }

export const LEGACY_LISTS = [
  { title: 'Idéregistrering', url: '/sites/hub/Lists/Ideregistrering/AllItems.aspx' },
  { title: 'Idébehandling', url: '/sites/hub/Lists/Idebehandling/AllItems.aspx' }
]

/**
 * The data adapter: «Standard» on «Ideer», the user not a processor.
 *
 * @param reads Reads that answer otherwise
 */
export function adapter(reads: Record<string, jest.Mock> = {}) {
  return {
    getIdeaProcesses: jest.fn(() => Promise.resolve([STANDARD])),
    getIdeaProcessData: jest.fn((process: IdeaConfigurationModel) =>
      Promise.resolve(process === OTHER ? OTHER_LIST : LIST)
    ),
    getLegacyIdeaLists: jest.fn(() => Promise.resolve(LEGACY_LISTS)),
    getIdeaPermissions: jest.fn(() => Promise.resolve({ canAdd: true, isProcessor: false })),
    // An idea read again after a save: as it was with what was saved, a new one the user's.
    getIdea: jest.fn((_process: any, id: number) =>
      Promise.resolve({
        ...(LIST.listItems.find((item) => item.Id === id) ?? { AuthorId: 7 }),
        Id: id,
        ...form.properties,
        ...Object.assign(
          {},
          ...itemActions.updateItem.mock.calls
            .filter(([itemId]) => itemId === id)
            .map(([, properties]) => properties)
        )
      })
    ),
    // The settings: the list is right, and a save or a new process goes through.
    checkIdeaList: jest.fn(() =>
      Promise.resolve({
        exists: true,
        hasContentType: true,
        missingFields: [],
        editsOwnOnly: true,
        hasProcessorsLevel: true
      })
    ),
    saveIdeaProcess: jest.fn(() => Promise.resolve()),
    addIdeaProcess: jest.fn(() => Promise.resolve(5)),
    // An idea's row in Prosjektdata, as the form edits it.
    getProjectData: jest.fn((id: number) =>
      Promise.resolve({
        id,
        fields: [{ internalName: 'Title' }, { internalName: 'GtProjectOwner' }],
        fieldValues: { id },
        listId: 'project-data',
        canEdit: true
      })
    ),
    ...reads
  }
}

/** The data adapter for a processor. */
export const processorAdapter = () =>
  adapter({
    getIdeaPermissions: jest.fn(() => Promise.resolve({ canAdd: true, isProcessor: true }))
  })

/**
 * The module on the hub, as the web part renders it, for the user with id 7.
 *
 * @param options The data adapter, and whether the user is a site administrator
 */
export function renderModule({
  dataAdapter = adapter(),
  isSiteAdmin = false
}: { dataAdapter?: Record<string, jest.Mock>; isSiteAdmin?: boolean } = {}): RenderResult & {
  dataAdapter: Record<string, jest.Mock>
} {
  const rendered = render(
    // The web part's root has Fluent's announcer (`renderReact`), which the list's count needs.
    <AriaLiveAnnouncer>
      <TelemetryProvider component='IdeaModuleWebPart'>
        <IdeaModule
          title='Idémodul'
          ideaConfigurationList='Idékonfigurasjon'
          dataAdapter={dataAdapter as any}
          webAbsoluteUrl={HUB}
          pageContext={{ legacyPageContext: { userId: 7 }, user: USER } as any}
          isSiteAdmin={isSiteAdmin}
        />
      </TelemetryProvider>
    </AriaLiveAnnouncer>
  )
  return { dataAdapter, ...rendered }
}

/** What the module keeps on this device for the hub. */
export const storedChoices = () =>
  JSON.parse(window.localStorage.getItem(`pp_ideaModule_${HUB}`) ?? 'null')
