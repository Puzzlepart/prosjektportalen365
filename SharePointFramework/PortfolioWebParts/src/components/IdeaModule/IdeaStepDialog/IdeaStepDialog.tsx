import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Radio,
  RadioGroup,
  Textarea
} from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { getFluentIcon, UserMessage } from 'pp365-shared-library'
import React, { FC } from 'react'
import styles from './IdeaStepDialog.module.scss'
import { useIdeaStepDialog } from './useIdeaStepDialog'

/**
 * The dialog of a step a processor takes on an idea (D3): «Sett anbefaling» or «Sett beslutning»,
 * with the process's text, its choices and a required comment. The decision shows the score and
 * the priority above the choices, and a warning when the idea is not fully scored.
 */
export const IdeaStepDialog: FC = () => {
  const dialog = useIdeaStepDialog()
  if (!dialog.isOpen) return null
  return (
    <Dialog
      open
      onOpenChange={(_event, data) => {
        // A click beside the dialog would lose what was typed: Escape and the buttons close it.
        if (!data.open && data.type !== 'backdropClick') dialog.cancel()
      }}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle
            action={
              <Button
                appearance='subtle'
                icon={getFluentIcon('Dismiss')}
                aria-label={strings.CloseText}
                title={strings.CloseText}
                onClick={dialog.cancel}
              />
            }
          >
            {dialog.title}
          </DialogTitle>
          <DialogContent className={styles.content}>
            <UserMessage intent='info' title={dialog.intro} text={dialog.description} />
            {dialog.scoring && (
              <dl className={styles.scoring}>
                {dialog.scoring.map(({ label, value }) => (
                  <div key={label} className={styles.scoringItem}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {dialog.showScoreWarning && (
              <UserMessage intent='warning' text={strings.Idea.NotFullyScoredText} />
            )}
            <Field label={dialog.choiceLabel} required>
              <RadioGroup
                value={dialog.choiceKey ?? ''}
                onChange={(_event, data) => dialog.setChoiceKey(data.value)}
              >
                {dialog.choices.map((choice) => (
                  <Radio key={choice.key} value={choice.key} label={choice.choice} />
                ))}
              </RadioGroup>
            </Field>
            <Field label={dialog.commentLabel} required>
              <Textarea
                value={dialog.comment}
                rows={3}
                resize='vertical'
                onChange={(_event, data) => dialog.setComment(data.value)}
              />
            </Field>
            {/* Rendered only on a failure: a message bar reads itself out as it mounts. */}
            {dialog.error && <UserMessage intent='error' text={dialog.error} />}
          </DialogContent>
          <DialogActions>
            <Button appearance='primary' disabled={!dialog.canSave} onClick={dialog.save}>
              {dialog.isSaving ? strings.Idea.SaveProgressText : strings.SaveButtonLabel}
            </Button>
            <Button onClick={dialog.cancel}>{strings.CancelButtonLabel}</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
