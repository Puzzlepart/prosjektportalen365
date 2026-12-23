import strings from 'SharedLibraryStrings'
import React from 'react'
import { FieldContainer } from '../../../FieldContainer'
import { GrowingTextarea } from '../../../GrowingTextarea'
import { useCustomEditPanelContext } from '../../context'
import { FieldElementComponent } from './types'

/**
 * Edits text over several lines, in a field that opens to the column's own number of lines.
 */
export const Note: FieldElementComponent = ({ field }) => {
  const context = useCustomEditPanelContext()
  return (
    <FieldContainer
      iconName='TextAlignLeft'
      label={field.displayName}
      description={field.description}
      required={field.required}
    >
      <GrowingTextarea
        lines={field.numberOfLines}
        defaultValue={context.model.get<string>(field)}
        onChange={(_, data) => context.model.set(field, data.value)}
        placeholder={strings.Placeholder.TextField}
      />
    </FieldContainer>
  )
}
