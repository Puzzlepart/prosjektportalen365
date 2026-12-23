import React, { FC } from 'react'
import styles from './IdeaPhaseBar.module.scss'
import { mergeClasses } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { getFluentIcon } from 'pp365-shared-library'
import { IIdeaPhaseStep } from './types'
import { useIdeaPhaseBar } from './useIdeaPhaseBar'

/** The class of a phase the idea has been through, is in, or has ahead. */
const STATE_CLASSES: Record<IIdeaPhaseStep['state'], string> = {
  done: styles.done,
  current: styles.current,
  remaining: styles.remaining
}

/**
 * The phases an idea goes through (D111): those it has been through with a check, the one it is in
 * marked, and those ahead in a readable grey, not a disabled one (WCAG 1.4.3). An ordered list,
 * where they were tabs that did nothing, the other phases disabled and the arrows between them
 * nameless tabs (WCAG 1.3.1, 4.1.2). What the icon and the colour say is there in words for screen
 * readers.
 */
export const IdeaPhaseBar: FC = () => {
  const phases = useIdeaPhaseBar()
  return (
    // An explicit role: Safari drops a list's role when its markers are hidden.
    <ol className={styles.ideaPhases} role='list' aria-label={strings.Idea.PhasesLabel}>
      {phases.map((phase, index) => (
        <li
          key={phase.stage}
          className={styles.step}
          aria-current={phase.state === 'current' ? 'step' : undefined}
        >
          <span className={mergeClasses(styles.phase, STATE_CLASSES[phase.state])}>
            {getFluentIcon(phase.iconName, {
              size: 20,
              bundle: false,
              filled: phase.state !== 'remaining'
            })}
            {phase.name}
            {phase.stateText && <span className={styles.stateText}>, {phase.stateText}</span>}
          </span>
          {index < phases.length - 1 && (
            <span className={styles.separator} aria-hidden>
              {getFluentIcon('ChevronRight', { size: 20 })}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}
