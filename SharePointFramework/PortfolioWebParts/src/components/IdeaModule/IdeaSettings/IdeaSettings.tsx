import {
  Button,
  Field,
  Input,
  Link,
  Select,
  Spinner,
  Textarea,
  useId
} from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { BasePanel, getFluentIcon, UserMessage } from 'pp365-shared-library'
import React, { FC } from 'react'
import { SETTINGS_FOCUS_TARGET } from '../focusTargets'
import styles from './IdeaSettings.module.scss'
import { useIdeaSettings } from './useIdeaSettings'

/** A step's text and choices, as the settings edit them. */
type StepSettings = ReturnType<typeof useIdeaSettings>['recommendation']

/**
 * A step's section: the text in its dialog, and each choice's text and the value it writes, picked
 * among the list field's own choices.
 */
const StepSection: FC<{ title: string; step: StepSettings }> = ({ title, step }) => {
  const headingId = useId('idea-settings-step')
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.sectionTitle}>
        {title}
      </h3>
      <Field label={strings.Idea.DialogTextLabel}>
        <Textarea
          value={step.text}
          rows={3}
          resize='vertical'
          onChange={(_event, data) => step.setText(data.value)}
        />
      </Field>
      <div className={styles.choices}>
        {step.choices.map((choice) => (
          <fieldset key={choice.key} className={styles.choice}>
            <legend>{choice.legend}</legend>
            <Field label={strings.Idea.ChoiceTextLabel}>
              <Input
                value={choice.choice}
                onChange={(_event, data) => step.updateChoice(choice.key, { choice: data.value })}
              />
            </Field>
            <Field label={strings.Idea.ChoiceValueLabel}>
              <Select
                value={choice.recommendation}
                onChange={(_event, data) =>
                  step.updateChoice(choice.key, { recommendation: data.value })
                }
              >
                {choice.values.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
          </fieldset>
        ))}
      </div>
    </section>
  )
}

/**
 * A process's settings, for a site administrator (R1, D16, D43): its name and list, the start
 * page's heading and sentence, the recommendation's and the decision's texts and choices, and the
 * check of its list (D42), each a part of its own, two side by side where there is room (D89); with
 * the way back to the start page, to a new process and to the other processes' settings.
 */
export const IdeaSettings: FC = () => {
  const view = useIdeaSettings()
  const processHeadingId = useId('idea-settings-process')
  const startHeadingId = useId('idea-settings-start')
  const checkHeadingId = useId('idea-settings-check')
  const otherProcessesId = useId('idea-settings-other')
  return (
    <div className={styles.settings}>
      <div className={styles.header}>
        <h2 className={styles.title} tabIndex={-1} {...{ [SETTINGS_FOCUS_TARGET]: 'heading' }}>
          {view.title}
        </h2>
        <div className={styles.headerActions}>
          <Button
            appearance='subtle'
            icon={getFluentIcon('ArrowLeft', { size: 20 })}
            onClick={view.back}
          >
            {strings.Idea.BackToStartText}
          </Button>
          <Button icon={getFluentIcon('Add', { size: 20 })} onClick={view.openNewProcess}>
            {strings.Idea.NewProcessText}
          </Button>
        </div>
      </div>
      {view.otherProcesses.length > 0 && (
        <nav className={styles.otherProcesses} aria-labelledby={otherProcessesId}>
          <span id={otherProcessesId} className={styles.otherProcessesLabel}>
            {strings.Idea.OtherProcessesLabel}
          </span>
          <ul>
            {view.otherProcesses.map((other) => (
              <li key={other.id}>
                <Link href={other.href} onClick={other.onClick}>
                  {other.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className={styles.sections}>
        <section className={styles.section} aria-labelledby={processHeadingId}>
          <h3 id={processHeadingId} className={styles.sectionTitle}>
            {strings.Idea.ProcessSectionTitle}
          </h3>
          <Field
            label={strings.Idea.ProcessNameLabel}
            required
            validationState={view.nameError ? 'error' : 'none'}
            validationMessage={view.nameError}
          >
            <Input
              value={view.settings.title}
              onChange={(_event, data) => view.update({ title: data.value })}
            />
          </Field>
          <Field
            label={strings.Idea.ProcessListLabel}
            required
            hint={strings.Idea.ProcessListHint}
            validationState={view.listError ? 'error' : 'none'}
            validationMessage={view.listError}
          >
            <Input
              value={view.settings.listTitle}
              onChange={(_event, data) => view.update({ listTitle: data.value })}
            />
          </Field>
        </section>
        <section className={styles.section} aria-labelledby={startHeadingId}>
          <h3 id={startHeadingId} className={styles.sectionTitle}>
            {strings.Idea.StartPageSectionTitle}
          </h3>
          <Field label={strings.Idea.StartHeadingLabel} hint={strings.Idea.ModuleTextHint}>
            <Input
              value={view.settings.startHeading}
              placeholder={strings.Idea.StartPageHeading}
              onChange={(_event, data) => view.update({ startHeading: data.value })}
            />
          </Field>
          <Field label={strings.Idea.StartIntroLabel} hint={strings.Idea.ModuleTextHint}>
            <Textarea
              value={view.settings.startIntro}
              placeholder={strings.Idea.StartPageIntro}
              rows={2}
              resize='vertical'
              onChange={(_event, data) => view.update({ startIntro: data.value })}
            />
          </Field>
        </section>
        <StepSection title={strings.Idea.RecommendationSectionTitle} step={view.recommendation} />
        <StepSection title={strings.Idea.DecisionSectionTitle} step={view.decision} />
        <section className={styles.section} aria-labelledby={checkHeadingId}>
          <h3 id={checkHeadingId} className={styles.sectionTitle}>
            {strings.Idea.ListCheckSectionTitle}
          </h3>
          <p className={styles.sectionText}>{strings.Idea.ListCheckDescription}</p>
          {view.isChecking ? (
            <Spinner size='tiny' labelPosition='after' label={strings.Idea.ListCheckRunningText} />
          ) : (
            <ul className={styles.checks}>
              {view.checkLines.map((line) => (
                <li key={line.text} className={line.ok ? styles.ok : styles.problem}>
                  <span className={styles.checkIcon} aria-hidden>
                    {getFluentIcon(line.ok ? 'CheckmarkCircle' : 'Warning', { size: 20 })}
                  </span>
                  <span>{line.text}</span>
                </li>
              ))}
            </ul>
          )}
          <div>
            <Button disabledFocusable={!view.canCheck} onClick={view.checkAgain}>
              {strings.Idea.ListCheckAgainText}
            </Button>
          </div>
        </section>
      </div>
      {/* Rendered only on a failure: a message bar reads itself out as it mounts. The buttons stay
          focusable while they wait, so the focus is not lost as they save or check (WCAG 2.4.3). */}
      {view.error && <UserMessage intent='error' text={view.error} />}
      <div className={styles.footer}>
        <Button appearance='primary' disabledFocusable={!view.canSave} onClick={view.save}>
          {view.isSaving ? strings.Idea.SaveProgressText : strings.SaveButtonLabel}
        </Button>
        <Button onClick={view.back}>{strings.CancelButtonLabel}</Button>
      </div>
      {view.newProcess && (
        <BasePanel
          open
          headerText={strings.Idea.NewProcessText}
          onClose={view.newProcess.close}
          footer={
            <div className={styles.footer}>
              <Button
                appearance='primary'
                disabledFocusable={!view.newProcess.canAdd}
                onClick={view.newProcess.add}
              >
                {strings.Idea.AddProcessText}
              </Button>
              <Button onClick={view.newProcess.close}>{strings.CancelButtonLabel}</Button>
            </div>
          }
        >
          <div className={styles.newProcess}>
            <p>{view.newProcess.intro}</p>
            <Field label={strings.Idea.ProcessNameLabel} required>
              <Input
                value={view.newProcess.title}
                onChange={(_event, data) => view.newProcess.setTitle(data.value)}
              />
            </Field>
            <Field
              label={strings.Idea.ProcessListLabel}
              required
              hint={strings.Idea.ProcessListHint}
            >
              <Input
                value={view.newProcess.listTitle}
                onChange={(_event, data) => view.newProcess.setListTitle(data.value)}
              />
            </Field>
            {view.newProcess.error && <UserMessage intent='error' text={view.newProcess.error} />}
          </div>
        </BasePanel>
      )}
    </div>
  )
}
