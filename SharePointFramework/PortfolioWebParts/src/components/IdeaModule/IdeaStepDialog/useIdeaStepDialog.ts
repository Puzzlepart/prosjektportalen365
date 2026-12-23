import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useTelemetry } from 'pp365-shared-library/lib/telemetry'
import resource from 'SharedResources'
import { useEffect, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import {
  DECIDE_FOCUS_TARGET,
  focusMarked,
  RECOMMEND_FOCUS_TARGET,
  TITLE_FOCUS_TARGET
} from '../focusTargets'
import { choiceVariant, getStepChoices, isFullyScored, readScore } from '../ideaFlow'
import { CLOSE_DIALOG, IDEA_SAVED } from '../reducer'
import { useIdeaReadBack } from '../useIdeaReadBack'

/**
 * Component logic hook for `IdeaStepDialog`: the recommendation or the decision of an idea, one of
 * the process's own choices with a required comment, as the old commands asked (D3). The decision
 * shows the score and the priority, and warns when the idea is not fully scored. The choice is
 * saved, counted for usage statistics, read again and told in a toast; a save that fails is told in
 * the dialog, which keeps what was typed.
 */
export function useIdeaStepDialog() {
  const { state, dispatch, process, list, itemActions, notify } = useIdeaModuleContext()
  const telemetry = useTelemetry()
  const readBack = useIdeaReadBack()
  const [choiceKey, setChoiceKey] = useState<string>()
  const [comment, setComment] = useState('')
  const [isSaving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const step = state.dialog?.step
  const ideaId = state.dialog?.ideaId

  // Each opening starts empty.
  useEffect(() => {
    setChoiceKey(undefined)
    setComment('')
    setError(undefined)
  }, [step, ideaId])

  const idea = ideaId ? list?.listItems.find((item) => item.Id === ideaId) : undefined
  if (!step || !idea || !process) return { isOpen: false } as const

  const isDecision = step === 'decision'
  const choices = getStepChoices(process, step)
  const isScored = isFullyScored(idea)
  const score = readScore(idea.GtIdeaScore)
  const trimmedComment = comment.trim()

  /**
   * Saves the choice and the comment, and closes the dialog.
   */
  const saveStep = async () => {
    const choice = choices.find(({ key }) => key === choiceKey)
    if (!choice || !trimmedComment) return
    setSaving(true)
    setError(undefined)
    const properties = isDecision
      ? { GtIdeaDecision: choice.recommendation, GtIdeaDecisionComment: trimmedComment }
      : { GtIdeaRecommendation: choice.recommendation, GtIdeaRecommendationComment: trimmedComment }
    try {
      await itemActions.updateItem(idea.Id, properties)
    } catch {
      // The shared item hook counted the failure once, by its code.
      setError(isDecision ? strings.Idea.DecisionFailedText : strings.Idea.RecommendationFailedText)
      setSaving(false)
      return
    }
    telemetry.track(isDecision ? 'idea.decided' : 'idea.recommended', choiceVariant(choice.key))
    const item = await readBack(idea.Id, { ...idea, ...properties })
    dispatch(IDEA_SAVED({ processId: process.id, item }))
    dispatch(CLOSE_DIALOG())
    setSaving(false)
    notify(
      'success',
      isDecision ? strings.Idea.DecisionSavedTitle : strings.Idea.RecommendationSavedTitle
    )
    // The step's button may be gone with the step taken: the focus goes to the idea's title.
    focusMarked(TITLE_FOCUS_TARGET)
  }

  /**
   * Closes the dialog without saving, and gives the focus back to the step's button.
   */
  const cancel = () => {
    if (isSaving) return
    dispatch(CLOSE_DIALOG())
    focusMarked(isDecision ? DECIDE_FOCUS_TARGET : RECOMMEND_FOCUS_TARGET)
  }

  return {
    isOpen: true,
    title: isDecision ? strings.Idea.SetDecisionText : strings.Idea.SetRecommendationText,
    intro: format(
      isDecision ? strings.Idea.DecisionDialogIntro : strings.Idea.RecommendationDialogIntro,
      idea.Title
    ),
    description:
      (isDecision ? process.description?.processing : process.description?.registration) ||
      undefined,
    choiceLabel: isDecision
      ? resource.SiteFields_GtIdeaDecision_DisplayName
      : resource.SiteFields_GtIdeaRecommendation_DisplayName,
    commentLabel: isDecision
      ? resource.SiteFields_GtIdeaDecisionComment_DisplayName
      : resource.SiteFields_GtIdeaRecommendationComment_DisplayName,
    choices,
    choiceKey,
    setChoiceKey,
    comment,
    setComment,
    scoring: isDecision
      ? [
          {
            label: resource.SiteFields_GtIdeaScore_DisplayName,
            value: isScored && score !== undefined ? String(score) : strings.NotSet
          },
          {
            label: resource.SiteFields_GtIdeaPriority_DisplayName,
            value:
              (typeof idea.GtIdeaPriority === 'string' && idea.GtIdeaPriority) || strings.NotSet
          }
        ]
      : undefined,
    showScoreWarning: isDecision && !isScored,
    error,
    isSaving,
    canSave: !!choiceKey && !!trimmedComment && !isSaving,
    save: () => {
      void saveStep()
    },
    cancel
  } as const
}
