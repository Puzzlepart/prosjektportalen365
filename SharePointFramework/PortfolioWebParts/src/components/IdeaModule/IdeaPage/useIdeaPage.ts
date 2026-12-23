import { AccordionToggleEventHandler } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format, formatDayMonth, ListMenuItem } from 'pp365-shared-library'
import { useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import {
  canEditIdea,
  canScoreIdea,
  canTakeStep,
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

/** The reporter, whom the page shows under the title and not among the fields (D108). */
const REPORTER_FIELD = 'GtIdeaReporter'

/**
 * Component logic hook for `IdeaPage`: the way back, who reported the open idea and when it was last
 * changed (D108), its fields in the groups of the content type «Idé», the registration folded away
 * once the idea is in processing, and the actions the user may take on it: «Rediger» and «Slett»
 * (D19), and for a processor the flow's next step, «Sett anbefaling», «Vurder idé», «Sett
 * beslutning» or «Opprett prosjektdata» (D3, R5, D39).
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
      reporter: pickColumns(listColumns, [REPORTER_FIELD], props.hiddenRegFields)[0],
      registration: pickColumns(
        listColumns,
        REGISTRATION_FIELDS.filter((fieldName) => fieldName !== REPORTER_FIELD),
        props.hiddenRegFields
      ),
      // The scoring has its own section (R5).
      processing: pickColumns(
        listColumns,
        PROCESSING_FIELDS.filter((fieldName) => !SCORING_FIELDS.includes(fieldName)),
        props.hiddenProcFields
      ),
      recommendation: pickColumns(listColumns, RECOMMENDATION_FIELDS)
    }
  }, [list, props.hiddenRegFields, props.hiddenProcFields])

  // «Tilbake», to where the idea was opened from: the toolbar's command, as in the dynamic list.
  const backItems = [
    new ListMenuItem(strings.Idea.BackText, context.back?.description)
      .setIcon('ArrowLeft')
      .setOnClick(() => context.navigate(context.back.target))
      .makeConditional(!!context.back)
  ].filter(Boolean)

  if (!idea) return { idea, backItems, columns, openItems, handleToggle } as const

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
  const changedOn = formatDayMonth(idea.item.Modified)
  const changedBy: string | undefined = idea.item.Editor

  return {
    idea,
    backItems,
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
    // The flow's next step is the primary button; a rejected idea has none (D98).
    isRecommendingNext: idea.stage === IdeaPhase.Registration,
    isScoringNext: idea.stage === IdeaPhase.Processing && !isFullyScored(idea.item),
    isDecidingNext: idea.stage === IdeaPhase.Processing && isFullyScored(idea.item),
    openScoring: () => context.dispatch(OPEN_SCORING({ ideaId: idea.item.Id })),
    openStep: (step: IdeaStep) => context.dispatch(OPEN_DIALOG({ step, ideaId: idea.item.Id })),
    projectData,
    openEdit: () => context.dispatch(OPEN_FORM({ ideaId: idea.item.Id })),
    deleteIdea: () => {
      void removeIdea()
    },
    isInProcessing: idea.phase !== IdeaPhase.Registration,
    // An idea without a reporter says nothing of one.
    reporterColumn: idea.item[REPORTER_FIELD] ? columns.reporter : undefined,
    lastChanged:
      changedOn && changedBy
        ? format(strings.Idea.LastChangedText, changedOn, changedBy)
        : changedOn || undefined,
    pagerKey: `${process.id}-${context.view.view.key}`
  } as const
}
