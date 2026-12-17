import {
  Popover,
  PopoverSurface,
  PopoverTrigger,
  PositioningProps,
  Tooltip,
  mergeClasses
} from '@fluentui/react-components'
import React, { FC } from 'react'
import styles from './PersonCard.module.scss'
import { PersonCardDetails } from './PersonCardDetails'
import { IPersonCardProps } from './types'
import { usePersonCard } from './usePersonCard'

/**
 * Below the person, on the side with room; beside or above where below has none.
 */
const POSITIONING: PositioningProps = {
  position: 'below',
  align: 'start',
  fallbackPositions: ['after', 'before', 'above']
}

/**
 * A person a list shows, as a button that opens a card about them, as SharePoint's own people do:
 * a click, Enter or Space opens it, Escape and a click elsewhere close it, and the focus goes back
 * to the person (WCAG 2.1.1, 2.4.3). The card is a dialog named by the person (`trapFocus`), which
 * takes the focus itself so a screen reader reads it from the top, and Tab goes on to its actions.
 * Its profile is fetched as it opens, never as the list loads (`fetchPersonProfile`). A person
 * without an e-mail address or a login is shown as the list shows them, with no card.
 */
export const PersonCard: FC<IPersonCardProps> = (props) => {
  const card = usePersonCard(props)
  if (!props.person.email) return <>{props.children}</>

  const button = (
    <button
      ref={card.setTrigger}
      type='button'
      className={mergeClasses(styles.trigger, props.className)}
      aria-haspopup='dialog'
    >
      {props.children}
    </button>
  )

  return (
    <Popover
      open={card.open}
      onOpenChange={card.onOpenChange}
      trapFocus
      withArrow
      positioning={POSITIONING}
    >
      <PopoverTrigger disableButtonEnhancement>
        {props.tooltip ? (
          <Tooltip
            content={props.tooltip}
            relationship='label'
            withArrow
            positioning={{ target: card.tooltipTarget }}
            {...card.tooltipVisibility}
          >
            {button}
          </Tooltip>
        ) : (
          button
        )}
      </PopoverTrigger>
      <PopoverSurface
        {...card.focusContent}
        aria-labelledby={card.nameId}
        className={mergeClasses(styles.surface, card.focusContent.className)}
      >
        <PersonCardDetails {...card} />
      </PopoverSurface>
    </Popover>
  )
}
