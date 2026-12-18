import { Button, Field, Input, Radio, RadioGroup, Textarea } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { BasePanel, UserMessage } from 'pp365-shared-library'
import React, { FC } from 'react'
import { PriorityBadge } from '../PriorityBadge'
import styles from './IdeaScoringPanel.module.scss'
import { useIdeaScoringPanel, useScoringTarget } from './useIdeaScoringPanel'

/**
 * The drawer of one idea: the score and the priority as they follow the choices, a radio group per
 * criterion with its levels' whole texts, the adjustment and its comment.
 */
const ScoringDrawer: FC<{ idea: Record<string, any> }> = ({ idea }) => {
  const panel = useIdeaScoringPanel(idea)
  return (
    <BasePanel
      open
      size='large'
      headerText={panel.title}
      onClose={panel.cancel}
      footer={
        <div className={styles.footer}>
          <Button appearance='primary' disabled={!panel.canSave} onClick={panel.save}>
            {panel.isSaving ? strings.Idea.SaveProgressText : strings.SaveButtonLabel}
          </Button>
          <Button onClick={panel.cancel}>{strings.CancelButtonLabel}</Button>
        </div>
      }
    >
      <div className={styles.body}>
        <dl className={styles.summary}>
          <div className={styles.summaryItem}>
            <dt>{panel.scoreLabel}</dt>
            <dd>{panel.scoreText}</dd>
          </div>
          <div className={styles.summaryItem}>
            <dt>{panel.priorityLabel}</dt>
            <dd>
              {panel.priority ? (
                <PriorityBadge label={panel.priority} />
              ) : (
                strings.Idea.PriorityByListText
              )}
            </dd>
          </div>
        </dl>
        {panel.criteria.map((criterion) => (
          <Field key={criterion.fieldName} label={criterion.title}>
            <RadioGroup
              value={panel.values[criterion.fieldName] ?? ''}
              onChange={(_event, data) => panel.setLevel(criterion.fieldName, data.value)}
            >
              {criterion.levels.map((level) => (
                <Radio key={level} value={level} label={level} />
              ))}
            </RadioGroup>
          </Field>
        ))}
        <Field
          label={panel.adjustmentLabel}
          validationState={panel.adjustmentError ? 'error' : 'none'}
          validationMessage={panel.adjustmentError}
        >
          <Input
            type='number'
            value={panel.adjustment}
            onChange={(_event, data) => panel.setAdjustment(data.value)}
          />
        </Field>
        <Field
          label={panel.commentLabel}
          required={panel.isCommentRequired}
          validationState={panel.commentError ? 'error' : 'none'}
          validationMessage={panel.commentError}
        >
          <Textarea
            value={panel.comment}
            rows={3}
            resize='vertical'
            onChange={(_event, data) => panel.setComment(data.value)}
          />
        </Field>
        {/* Rendered only on a failure: a message bar reads itself out as it mounts. */}
        {panel.error && <UserMessage intent='error' text={panel.error} />}
      </div>
    </BasePanel>
  )
}

/**
 * The scoring drawer «Vurder idé» (R5, D41), for processors, from the idea page and from a row's
 * score in the overview. Drawn anew for each idea, so it starts from the idea's own scoring.
 */
export const IdeaScoringPanel: FC = () => {
  const idea = useScoringTarget()
  return idea ? <ScoringDrawer key={idea.Id} idea={idea} /> : null
}
