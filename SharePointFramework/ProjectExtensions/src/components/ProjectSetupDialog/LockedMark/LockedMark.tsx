import { Tooltip } from '@fluentui/react-components'
import { LockClosedFilled } from '@fluentui/react-icons'
import React, { FC } from 'react'
import styles from './LockedMark.module.scss'
import { ILockedMarkProps } from './types'

/**
 * The lock beside an item the template requires, which cannot be left out: a filled lock in the
 * brand colour, as the buttons' filled icons (the project information panel's button beside a
 * project's title), 10 % smaller than theirs (18 px), named by its tooltip (WCAG 1.1.1).
 */
export const LockedMark: FC<ILockedMarkProps> = ({ label }) => (
  <Tooltip content={label} relationship='label'>
    <span role='img' className={styles.root}>
      <LockClosedFilled />
    </span>
  </Tooltip>
)
