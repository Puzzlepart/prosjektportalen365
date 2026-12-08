import {
  Body1,
  InteractionTag,
  InteractionTagPrimary,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Subtitle2
} from '@fluentui/react-components'
import React, { FC } from 'react'
import { getFluentIcon } from '../../icons'
import styles from './ShieldedIndicator.module.scss'
import { IShieldedIndicatorProps } from './types'
import { useShieldedIndicator } from './useShieldedIndicator'

/**
 * Tells that the project is shielded: a tag beside a web part's title, whose shield fills on hover
 * and keyboard focus, and whose click opens what shielding means. It brings no provider of its
 * own: it sits under the title's.
 */
export const ShieldedIndicator: FC<IShieldedIndicatorProps> = (props) => {
  const { text, infoTitle, infoText } = useShieldedIndicator()
  return (
    <Popover withArrow positioning='below-start'>
      <InteractionTag
        size='small'
        appearance='filled'
        shape='rounded'
        className={[styles.root, props.className].filter(Boolean).join(' ')}
      >
        <PopoverTrigger disableButtonEnhancement>
          <InteractionTagPrimary
            className={styles.tag}
            icon={getFluentIcon('Shield', { className: styles.icon })}
          >
            {text}
          </InteractionTagPrimary>
        </PopoverTrigger>
      </InteractionTag>
      <PopoverSurface className={styles.info}>
        <Subtitle2>{infoTitle}</Subtitle2>
        <Body1>{infoText}</Body1>
      </PopoverSurface>
    </Popover>
  )
}
