import { mergeClasses, Textarea } from '@fluentui/react-components'
import React, { FC } from 'react'
import styles from './GrowingTextarea.module.scss'
import { IGrowingTextareaProps } from './types'
import { useGrowingTextarea } from './useGrowingTextarea'

/**
 * The one field for text over several lines, in every form: two lines, the number its column says
 * (`lines`) while it is in use, taller as the text grows, and as tall as the user drags its corner
 * until the focus leaves it. A `Field` or `FieldContainer` around it gives it its label.
 */
export const GrowingTextarea: FC<IGrowingTextareaProps> = ({
  lines,
  monospace,
  onFocus,
  onBlur,
  ...props
}) => {
  const field = useGrowingTextarea({ lines, onFocus, onBlur })
  return (
    <Textarea
      {...props}
      className={styles.growingTextarea}
      style={field.style}
      resize='vertical'
      textarea={{ className: mergeClasses(styles.textarea, monospace && styles.monospace) }}
      onPointerDown={field.onPointerDown}
      onFocus={field.onFocus}
      onBlur={field.onBlur}
    />
  )
}

GrowingTextarea.displayName = 'GrowingTextarea'
