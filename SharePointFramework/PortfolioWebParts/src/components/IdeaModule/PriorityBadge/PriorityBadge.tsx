import { Badge } from '@fluentui/react-components'
import React, { FC } from 'react'
import { priorityColor } from '../ideaScoring'
import { IPriorityBadgeProps } from './types'

/**
 * An idea's priority as a badge: its name, with a colour by its place in the formula's order. The
 * name is always there, so the colour never tells the priority alone (WCAG 1.4.1). Nothing for an
 * idea without one.
 */
export const PriorityBadge: FC<IPriorityBadgeProps> = ({ label }) => {
  const name = typeof label === 'string' ? label.trim() : ''
  if (!name) return null
  return (
    <Badge appearance='tint' shape='rounded' color={priorityColor(label)}>
      {name}
    </Badge>
  )
}
