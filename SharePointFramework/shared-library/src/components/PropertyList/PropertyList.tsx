import { mergeClasses } from '@fluentui/react-components'
import React, { FC } from 'react'
import styles from './PropertyList.module.scss'
import { PropertyListItem } from './PropertyListItem'
import { IPropertyListProps } from './types'

/**
 * An item's fields in read mode, as the project information shows a project's: a description
 * list, so a screen reader tells which value belongs to which name (WCAG 1.3.1).
 */
export const PropertyList: FC<IPropertyListProps> = ({ properties, phaseText, className }) => (
  <dl className={mergeClasses(styles.root, className)}>
    {properties.map((model) => (
      <PropertyListItem key={model.internalName} model={model} phaseText={phaseText} />
    ))}
  </dl>
)
