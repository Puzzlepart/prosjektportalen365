import { Text } from '@fluentui/react-components'
import React, { FC } from 'react'
import styles from './PropertyListItem.module.scss'
import { renderPropertyValue } from './renderPropertyValue'
import { IPropertyListItemProps } from './types'

/**
 * A field's name and its value by the field's type, as a term and its description in a
 * description list (`PropertyList`, or a `dl` of the caller's own).
 */
export const PropertyListItem: FC<IPropertyListItemProps> = ({ model, phaseText, ...rest }) => (
  <div {...rest}>
    <dt>
      <Text title={model.displayName} weight='semibold' size={200} block truncate>
        {model.displayName}
      </Text>
    </dt>
    <dd className={styles.value}>{renderPropertyValue(model, phaseText)}</dd>
  </div>
)
