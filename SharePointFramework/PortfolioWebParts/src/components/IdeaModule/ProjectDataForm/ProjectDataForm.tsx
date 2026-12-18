import * as strings from 'PortfolioWebPartsStrings'
import { CustomEditPanel } from 'pp365-shared-library'
import React, { FC } from 'react'
import { IProjectDataFormProps } from './types'

/**
 * An idea's row in Prosjektdata in the shared form (D39), opened from the idea page's «Opprett
 * prosjektdata» or «Rediger prosjektdata».
 */
export const ProjectDataForm: FC<IProjectDataFormProps> = (props) => (
  <CustomEditPanel
    open
    headerText={props.headerText}
    fields={props.fields}
    fieldValues={props.fieldValues}
    dataAdapter={props.panelAdapter}
    hiddenFields={[]}
    targetWeb={props.targetWeb}
    targetListId={props.listId}
    onClose={props.onClose}
    submit={{
      onSubmit: props.onSubmit,
      saveProgressText: strings.Idea.SaveProgressText,
      error: props.error
    }}
  />
)
