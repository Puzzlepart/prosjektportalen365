import { mergeClasses, Tag } from '@fluentui/react-components'
import React, { FC } from 'react'
import styles from './StatusTag.module.scss'
import { IStatusTagProps } from './types'

/**
 * An idea's recommendation or decision in the overview, as a neutral tag (D104): the phase beside
 * it has the colours. Nothing for an idea without one.
 */
export const StatusTag: FC<IStatusTagProps> = ({ label, className }) => {
  if (!label) return null
  return (
    <Tag
      appearance='outline'
      size='small'
      className={mergeClasses(styles.statusTag, className)}
      title={label}
    >
      {label}
    </Tag>
  )
}
