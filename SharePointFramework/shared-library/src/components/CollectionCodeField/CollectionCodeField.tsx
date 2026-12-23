import React, { FC } from 'react'
import { GrowingTextarea } from '../GrowingTextarea'
import styles from './CollectionCodeField.module.scss'
import { ICollectionCodeFieldProps } from './types'

/** The lines the field opens to while it is in use: room for a filter or an iframe. */
const OPEN_LINES = 6

/**
 * Code (JSON, HTML) in a cell of PnP's `PropertyFieldCollectionData`, which has no field for text
 * over several lines. Its panel takes the theme from `renderThemedPanelBody`.
 */
export const CollectionCodeField: FC<ICollectionCodeFieldProps> = ({ field, value, onUpdate }) => (
  <div className={styles.collectionCodeField}>
    <GrowingTextarea
      aria-label={field.title}
      lines={OPEN_LINES}
      monospace
      spellCheck={false}
      placeholder={field.placeholder}
      value={value ?? ''}
      onChange={(_event, data) => onUpdate(field.id, data.value)}
    />
  </div>
)

CollectionCodeField.displayName = 'CollectionCodeField'
