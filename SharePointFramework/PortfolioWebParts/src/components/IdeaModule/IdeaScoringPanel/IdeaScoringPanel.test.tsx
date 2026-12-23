// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The panel is the library's, tested there: here a stand-in that
// names itself and shows its body and footer while open.
jest.mock('pp365-shared-library', () => {
  const React = jest.requireActual('react')
  return {
    __esModule: true,
    ...jest.requireActual('pp365-shared-library'),
    BasePanel: (props: any) =>
      props.open
        ? React.createElement(
            'div',
            { role: 'dialog', 'aria-label': props.headerText },
            props.children,
            props.footer
          )
        : null
  }
})

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { IdeaConfigurationModel } from 'models'
import strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { TelemetryProvider } from 'pp365-shared-library/lib/telemetry'
import {
  countedTelemetry,
  startTestTelemetry
} from 'pp365-shared-library/lib/telemetry/__fixtures__/testFixtures'
import * as React from 'react'
import { IdeaModuleContext, IIdeaModuleContext } from '../context'
import { SCORING_CRITERIA } from '../ideaFlow'
import { ScoreCell } from '../IdeaOverview/ScoreCell'
import { IdeaScoringSection } from '../IdeaScoringSection'
import { CLOSE_SCORING, IDEA_SAVED } from '../reducer'
import { IdeaPhase } from '../types'
import { IdeaScoringPanel } from './IdeaScoringPanel'

/**
 * The scoring (R5, D41): the drawer «Vurder idé», the idea page's section «Vurdering» and the
 * overview's score, each in the module's context as a stand-in. The drawer is found by its name and
 * its controls by plain DOM queries: its radio groups' labels are many.
 */
const process = new IdeaConfigurationModel({
  Id: 1,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer',
  GtIdeaRegistrationChoices: JSON.stringify({
    approve: { choice: 'Godkjenn', recommendation: 'Anbefalt' }
  })
} as any)

const CRITERION_NAMES = [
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
const levelOf = (index: number, number: number) =>
  `${number}=${CRITERION_NAMES[index]} nivå ${number}`

/** The priority's formula in the field's schema, as SharePoint stores it from the install script. */
const PRIORITY_SCHEMA =
  '<Field Type="Calculated" Name="GtIdeaPriority"><Formula>=IF(OR(ISBLANK(GtIdeaStrategicValue),' +
  'ISBLANK(GtIdeaQualityBenefit),ISBLANK(GtIdeaEconomicBenefit),ISBLANK(GtIdeaOperationalNeed),' +
  'ISBLANK(GtIdeaRisk)),&quot;\u2006Ikke satt&quot;,IF(GtIdeaScore&gt;22,&quot;\u2000Må ha&quot;,' +
  'IF(GtIdeaScore&gt;16,&quot;\u2001Bør ha&quot;,IF(GtIdeaScore&gt;8,&quot;\u2002Kan ha&quot;,' +
  '&quot;\u2003Skal ikke ha&quot;))))</Formula></Field>'

/** The list's fields: the criteria with their levels, and the priority with its formula. */
const FIELDS: any[] = [
  ...SCORING_CRITERIA.map((internalName, index) => ({
    internalName,
    displayName: CRITERION_NAMES[index],
    choices: [1, 2, 3, 4, 5].map((number) => levelOf(index, number))
  })),
  { internalName: 'GtIdeaPriority', SchemaXml: PRIORITY_SCHEMA }
]

/** A scoring of all five criteria, 5, 4, 4, 3 and 3: 19, «Bør ha». */
const SCORED = Object.fromEntries(
  SCORING_CRITERIA.map((fieldName, index) => [fieldName, levelOf(index, [5, 4, 4, 3, 3][index])])
)

/** An idea in processing, not scored, and one scored with an adjustment. */
const NOT_SCORED = { Id: 2, Title: 'Solceller på taket', GtIdeaRecommendation: 'Anbefalt' }
const WITH_SCORING = {
  Id: 3,
  Title: 'Grønt tak',
  GtIdeaRecommendation: 'Anbefalt',
  ...SCORED,
  GtIdeaManualScore: -2,
  GtIdeaManualComment: 'Krever mye drift',
  GtIdeaScore: 17,
  GtIdeaPriority: ' Bør ha'
}

/** The context's stand-ins, which the tests answer and read. */
const updateItem = jest.fn()
const getIdea = jest.fn()
const dispatch = jest.fn()
const notify = jest.fn()

/**
 * The module's context, with the drawer open on an idea, or none.
 *
 * @param options The idea the drawer is open on, the idea the page shows, and whether the user is
 * a processor
 */
function contextWith({
  scoringIdeaId,
  pageIdea,
  isProcessor = true
}: {
  scoringIdeaId?: number
  pageIdea?: Record<string, any>
  isProcessor?: boolean
} = {}) {
  return {
    props: { dataAdapter: { getIdea } },
    state: { scoring: scoringIdeaId ? { ideaId: scoringIdeaId } : undefined },
    dispatch,
    process,
    list: { listItems: [NOT_SCORED, WITH_SCORING], listColumns: [], fields: FIELDS },
    permissions: { canAdd: true, isProcessor },
    itemActions: { updateItem },
    notify,
    idea: pageIdea && {
      item: pageIdea,
      phase: IdeaPhase.Processing,
      stage: IdeaPhase.Processing
    }
  } as unknown as IIdeaModuleContext
}

/**
 * Renders under the module's context and the web part's usage statistics.
 *
 * @param element What to render
 * @param context The module's context
 */
function renderIn(element: React.ReactElement, context: IIdeaModuleContext) {
  return render(
    <TelemetryProvider component='IdeaModuleWebPart'>
      <IdeaModuleContext.Provider value={context}>{element}</IdeaModuleContext.Provider>
    </TelemetryProvider>
  )
}

/**
 * The drawer by its name.
 *
 * @param title The idea's title
 */
const drawerOf = (title: string) =>
  document.querySelector<HTMLElement>(
    `[role=dialog][aria-label="${format(strings.Idea.ScoringPanelTitle, title)}"]`
  )

/**
 * Chooses a level in the drawer.
 *
 * @param drawer The drawer
 * @param level The level's text
 */
const choose = (drawer: HTMLElement, level: string) =>
  fireEvent.click(drawer.querySelector(`input[type=radio][value="${level}"]`))

describe('IdeaScoringPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    startTestTelemetry()
  })

  it('shows each criterion with its levels as the list words them, and the score and the priority as they follow the choices: «Ikke satt» until all five are set (D11, D12)', () => {
    renderIn(<IdeaScoringPanel />, contextWith({ scoringIdeaId: 2 }))
    const drawer = drawerOf('Solceller på taket')
    expect(
      Array.from(drawer.querySelectorAll('label'))
        .map((label) => label.textContent)
        .filter((text) => CRITERION_NAMES.includes(text))
    ).toEqual(CRITERION_NAMES)
    expect(drawer.querySelectorAll('input[type=radio]')).toHaveLength(25)
    expect(within(drawer).getByText(format(strings.Idea.ScoredCountText, 0, 5))).toBeInTheDocument()
    choose(drawer, levelOf(0, 5))
    choose(drawer, levelOf(1, 4))
    expect(within(drawer).getByText(format(strings.Idea.ScoredCountText, 2, 5))).toBeInTheDocument()
    expect(within(drawer).getByText('Ikke satt')).toBeInTheDocument()
    choose(drawer, levelOf(2, 4))
    choose(drawer, levelOf(3, 3))
    choose(drawer, levelOf(4, 3))
    expect(within(drawer).getByText('19')).toBeInTheDocument()
    expect(within(drawer).getByText('Bør ha')).toBeInTheDocument()
    fireEvent.change(drawer.querySelector('input[type=number]'), { target: { value: '4' } })
    expect(within(drawer).getByText('23')).toBeInTheDocument()
    expect(within(drawer).getByText('Må ha')).toBeInTheDocument()
  })

  it('leaves the priority to the list when its formula has another shape', () => {
    const context = contextWith({ scoringIdeaId: 3 })
    context.list.fields = FIELDS.filter((field) => field.internalName !== 'GtIdeaPriority')
    renderIn(<IdeaScoringPanel />, context)
    const drawer = drawerOf('Grønt tak')
    expect(within(drawer).getByText('17')).toBeInTheDocument()
    expect(within(drawer).getByText(strings.Idea.PriorityByListText)).toBeInTheDocument()
  })

  it("starts from the idea's scoring, and requires a comment while the adjustment is not 0 (D41)", () => {
    renderIn(<IdeaScoringPanel />, contextWith({ scoringIdeaId: 3 }))
    const drawer = drawerOf('Grønt tak')
    const chosen = Array.from(drawer.querySelectorAll<HTMLInputElement>('input[type=radio]'))
      .filter((radio) => radio.checked)
      .map((radio) => radio.value)
    expect(chosen).toEqual(Object.values(SCORED))
    const adjustment = drawer.querySelector<HTMLInputElement>('input[type=number]')
    const comment = drawer.querySelector('textarea')
    expect([adjustment.value, comment.value]).toEqual(['-2', 'Krever mye drift'])
    const save = within(drawer).getByText(strings.SaveButtonLabel).closest('button')
    fireEvent.change(comment, { target: { value: ' ' } })
    expect(within(drawer).getByText(strings.Idea.AdjustmentCommentRequiredText)).toBeInTheDocument()
    expect(save).toBeDisabled()
    fireEvent.change(adjustment, { target: { value: '0' } })
    expect(within(drawer).queryByText(strings.Idea.AdjustmentCommentRequiredText)).toBeNull()
    expect(save).toBeEnabled()
  })

  it('tells a save that fails in the drawer, then saves, counts it once, reads the idea again and tells it (R5)', async () => {
    renderIn(<IdeaScoringPanel />, contextWith({ scoringIdeaId: 2 }))
    const drawer = drawerOf('Solceller på taket')
    ;[5, 4, 4, 3, 3].forEach((number, index) => choose(drawer, levelOf(index, number)))
    fireEvent.change(drawer.querySelector('input[type=number]'), { target: { value: '2' } })
    fireEvent.change(drawer.querySelector('textarea'), { target: { value: ' Lite drift ' } })
    const save = within(drawer).getByText(strings.SaveButtonLabel).closest('button')
    updateItem.mockRejectedValueOnce(new Error('Feil i listen'))
    fireEvent.click(save)
    expect(await within(drawer).findByText(strings.Idea.ScoringFailedText)).toBeInTheDocument()
    expect(countedTelemetry().usage).toEqual({})
    const saved = { ...NOT_SCORED, ...SCORED, GtIdeaScore: 21, GtIdeaPriority: ' Bør ha' }
    getIdea.mockResolvedValueOnce(saved)
    fireEvent.click(save)
    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith('success', strings.Idea.ScoringSavedTitle)
    )
    expect(updateItem).toHaveBeenLastCalledWith(2, {
      ...SCORED,
      GtIdeaManualScore: 2,
      GtIdeaManualComment: 'Lite drift'
    })
    expect(getIdea).toHaveBeenCalledWith(process, 2, [])
    expect(dispatch).toHaveBeenCalledWith(IDEA_SAVED({ processId: 1, item: saved }))
    expect(dispatch).toHaveBeenCalledWith(CLOSE_SCORING())
    expect(countedTelemetry().usage).toEqual({ 'IdeaModuleWebPart idea.scored': 1 })
  })

  it('closes without saving on «Avbryt»', () => {
    renderIn(<IdeaScoringPanel />, contextWith({ scoringIdeaId: 3 }))
    fireEvent.click(within(drawerOf('Grønt tak')).getByText(strings.CancelButtonLabel))
    expect(dispatch).toHaveBeenCalledWith(CLOSE_SCORING())
    expect(updateItem).not.toHaveBeenCalled()
  })

  it('draws nothing while the drawer is closed', () => {
    const { container } = renderIn(<IdeaScoringPanel />, contextWith())
    expect(container).toBeEmptyDOMElement()
  })
})

describe('IdeaScoringSection', () => {
  it('shows the score and the priority, each criterion with its number and its level to open, and the adjustment with its comment (D10)', () => {
    renderIn(<IdeaScoringSection />, contextWith({ pageIdea: WITH_SCORING, isProcessor: false }))
    expect(
      screen.getByRole('heading', { level: 3, name: strings.Idea.ScoringSectionTitle })
    ).toBeInTheDocument()
    expect(screen.getByText('17')).toBeInTheDocument()
    expect(screen.getByText('Bør ha')).toBeInTheDocument()
    const summaries = Array.from(document.querySelectorAll('summary')).map(
      (summary) => summary.textContent
    )
    expect(summaries).toEqual(
      CRITERION_NAMES.map((name, index) => `${name}: ${[5, 4, 4, 3, 3][index]}`)
    )
    expect(screen.getByText(levelOf(0, 5))).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.getByText('– Krever mye drift', { exact: false })).toBeInTheDocument()
  })

  it('says how many criteria are set while some are not, and that an idea is not scored before any is (D12)', () => {
    const partly = { Id: 4, Title: 'Delvis', [SCORING_CRITERIA[0]]: levelOf(0, 5) }
    const { unmount } = renderIn(<IdeaScoringSection />, contextWith({ pageIdea: partly }))
    expect(screen.getByText(format(strings.Idea.ScoredCountText, 1, 5))).toBeInTheDocument()
    expect(screen.getByText(`${CRITERION_NAMES[1]}: ${strings.NotSet}`)).toBeInTheDocument()
    unmount()
    renderIn(<IdeaScoringSection />, contextWith({ pageIdea: NOT_SCORED }))
    expect(screen.getByText(strings.Idea.NotScoredText)).toBeInTheDocument()
  })
})

describe('ScoreCell', () => {
  it('gives a processor a button that opens the drawer, named by what it shows and by the idea, and others the score as text (R5, WCAG 2.5.3)', () => {
    const { unmount } = renderIn(<ScoreCell item={WITH_SCORING} />, contextWith())
    const button = screen.getByRole('button')
    expect(button).toHaveAccessibleName(
      `17 – ${format(strings.Idea.ScoringPanelTitle, 'Grønt tak')}`
    )
    fireEvent.click(button)
    expect(dispatch).toHaveBeenCalledWith({ type: 'OPEN_SCORING', payload: { ideaId: 3 } })
    unmount()
    renderIn(<ScoreCell item={NOT_SCORED} />, contextWith())
    expect(screen.getByRole('button')).toHaveTextContent(strings.Idea.ScoreIdeaText)
  })

  it('offers no scoring of an idea that is only registered, as the idea page offers none (R5)', () => {
    const registered = { ...NOT_SCORED, GtIdeaRecommendation: 'Under vurdering' }
    const { container } = renderIn(<ScoreCell item={registered} />, contextWith())
    expect(screen.queryByRole('button')).toBeNull()
    expect(container).toHaveTextContent('')
  })

  it('shows how many criteria are set while some are not, and the score as text to a user who is no processor', () => {
    const partly = { Id: 4, Title: 'Delvis', [SCORING_CRITERIA[0]]: levelOf(0, 5) }
    const { container, unmount } = renderIn(
      <ScoreCell item={partly} />,
      contextWith({ isProcessor: false })
    )
    expect(container).toHaveTextContent(format(strings.Idea.ScoredCountText, 1, 5))
    expect(screen.queryByRole('button')).toBeNull()
    unmount()
    const { container: scored } = renderIn(
      <ScoreCell item={WITH_SCORING} />,
      contextWith({ isProcessor: false })
    )
    expect(scored).toHaveTextContent('17')
  })

  it('draws a full score against the most the criteria give, for the eye only, and no bar before (D105)', () => {
    const barIn = (item: Record<string, any>) => {
      const { container, unmount } = renderIn(<ScoreCell item={item} />, contextWith())
      const bar = container.querySelector('.fui-ProgressBar')
      const width = container.querySelector<HTMLElement>('.fui-ProgressBar__bar')?.style.width
      unmount()
      return bar && [width, bar.getAttribute('aria-hidden')]
    }
    expect(barIn(WITH_SCORING)).toEqual(['68%', 'true'])
    // An adjustment past either end.
    expect(barIn({ ...WITH_SCORING, GtIdeaScore: 28 })).toEqual(['100%', 'true'])
    expect(barIn({ ...WITH_SCORING, GtIdeaScore: -3 })).toEqual(['0%', 'true'])
    expect(barIn(NOT_SCORED)).toBeNull()
    expect(barIn({ Id: 4, Title: 'Delvis', [SCORING_CRITERIA[0]]: levelOf(0, 5) })).toBeNull()
  })
})
