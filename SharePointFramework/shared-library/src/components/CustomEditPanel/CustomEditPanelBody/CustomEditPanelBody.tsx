import { mergeClasses } from '@fluentui/react-components'
import React, { FC } from 'react'
import { useCustomEditPanelContext } from '../context'
import { DebugModel } from './DebugModel'
import styles from './CustomEditPanelBody.module.scss'

/**
 * Renders the editable fields, in one column or two, and optional model diagnostics.
 */
export const CustomEditPanelBody: FC = () => {
  const context = useCustomEditPanelContext()
  return (
    <>
      {context.props.debug && <DebugModel />}
      <div
        className={mergeClasses(
          styles.customEditPanelBody,
          context.props.columns === 2 && styles.twoColumns
        )}
      >
        {context.fields.map((field, key) => {
          const fieldElement = context.getFieldElement(field)
          return fieldElement && <div key={key}>{fieldElement}</div>
        })}
      </div>
    </>
  )
}
