import { AccordionToggleEventHandler } from '@fluentui/react-components'
import { CSSProperties, useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import {
  canEditIdea,
  canScoreIdea,
  canTakeStep,
  DECISION_FIELDS,
  getStepChoices,
  isFullyScored,
  pickColumns,
  PROCESSING_FIELDS,
  RECOMMENDATION_FIELDS,
  REGISTRATION_FIELDS,
  SCORING_FIELDS
} from '../ideaFlow'
import { useProjectData } from '../ProjectDataForm'
import { IDEAS_DELETED, OPEN_DIALOG, OPEN_FORM, OPEN_SCORING } from '../reducer'
import { IdeaPhase, IdeaStep } from '../types'

/** The status section's colours for an approval, a consideration and a rejection. */
const STATUS_COLOURS: Record<string, Pick<CSSProperties, 'backgroundColor' | 'borderColor'>> = {
  approve: {
    backgroundColor: 'var(--colorPaletteLightGreenBackground1)',
    borderColor: 'var(--colorPaletteLightGreenBorder1)'
  },
  consideration: {
    backgroundColor: 'var(--colorPaletteYellowBackground1)',
    borderColor: 'var(--colorPaletteYellowBorder1)'
  },
  reject: {
    backgroundColor: 'var(--colorPaletteRedBackground1)',
    borderColor: 'var(--colorPaletteRedBorder1)'
  }
}

/**
 * Component logic hook for `IdeaPage`: the open idea's fields in the groups of the content type
 * «Idé», the registration folded away once the idea is in processing, the status section's fields
 * and colour, from the recommendation while the idea is registered and from the decision after,
 * and the actions the user may take on it: «Rediger» and «Slett» (D19), and for a processor the
 * flow's next step, «Sett anbefaling», «Vurder idé», «Sett beslutning» or «Opprett prosjektdata»
 * (D3, R5, D39).
 */
export function useIdeaPage() {
  const context = useIdeaModuleContext()
  const { idea, process, list, props } = context
  const [openItems, setOpenItems] = useState(['registration'])
  const projectData = useProjectData()

  const handleToggle: AccordionToggleEventHandler<string> = (_event, data) => {
    setOpenItems(data.openItems as string[])
  }

  /** The open idea's fields, in the groups the idea page shows, as the list's columns. */
  const columns = useMemo(() => {
    const listColumns = list?.listColumns ?? []
    return {
      registration: pickColumns(listColumns, REGISTRATION_FIELDS, props.hiddenRegFields),
      // The scoring has its own section (R5).
      processing: pickColumns(
        listColumns,
        PROCESSING_FIELDS.filter((fieldName) => !SCORING_FIELDS.includes(fieldName)),
        props.hiddenProcFields
      ),
      recommendation: pickColumns(listColumns, RECOMMENDATION_FIELDS),
      decision: pickColumns(listColumns, DECISION_FIELDS)
    }
  }, [list, props.hiddenRegFields, props.hiddenProcFields])

  if (!idea) return { idea, columns, openItems, handleToggle } as const

  const { isProcessor } = context.permissions

  /**
   * Deletes the idea after the library's dialog has asked, and opens the view's overview.
   */
  const removeIdea = async () => {
    const ids = await context.itemActions.deleteItems([idea.item])
    if (!ids.length) return
    context.dispatch(IDEAS_DELETED({ processId: process.id, ids }))
    context.navigate({ processId: process.id, view: context.view?.view.key })
  }

  /**
   * Whether the user may take a step on the idea: a processor, at the step's phase, with choices.
   *
   * @param step The recommendation or the decision
   */
  const canTake = (step: IdeaStep) =>
    canTakeStep(step, idea.phase, isProcessor) && getStepChoices(process, step).length > 0
  const isInProcessing = idea.phase !== IdeaPhase.Registration
  const choices = isInProcessing ? process.processing : process.registration
  const statusValue = isInProcessing ? idea.item.GtIdeaDecision : idea.item.GtIdeaRecommendation
  // A decision «Godkjent og synkronisert» is no choice of the process, but approves (D36).
  const statusKey =
    idea.phase === IdeaPhase.Provisioned
      ? 'approve'
      : choices.find((choice) => choice.recommendation === statusValue)?.key
  const colours = STATUS_COLOURS[statusKey] ?? {
    backgroundColor: 'var(--colorNeutralBackground2)',
    borderColor: 'var(--colorNeutralBackground4)'
  }

  return {
    idea,
    columns,
    openItems,
    handleToggle,
    // «Rediger» for a processor always and for whoever registered it until it is recommended;
    // «Slett» for processors only, and never for the reporter (D19).
    canEdit: canEditIdea(idea.item, isProcessor, context.userId),
    canDelete: isProcessor,
    canRecommend: canTake('recommendation'),
    canDecide: canTake('decision'),
    // The scoring for a processor once the idea is in processing; first while it is not scored.
    canScore: canScoreIdea(idea.phase, isProcessor),
    isScoringNext: idea.phase === IdeaPhase.Processing && !isFullyScored(idea.item),
    openScoring: () => context.dispatch(OPEN_SCORING({ ideaId: idea.item.Id })),
    openStep: (step: IdeaStep) => context.dispatch(OPEN_DIALOG({ step, ideaId: idea.item.Id })),
    projectData,
    openEdit: () => context.dispatch(OPEN_FORM({ ideaId: idea.item.Id })),
    deleteIdea: () => {
      void removeIdea()
    },
    isInProcessing,
    statusColumns: isInProcessing ? columns.decision : columns.recommendation,
    statusStyle: {
      backgroundColor: colours.backgroundColor,
      border: `1px solid ${colours.borderColor}`
    } as CSSProperties
  } as const
}
