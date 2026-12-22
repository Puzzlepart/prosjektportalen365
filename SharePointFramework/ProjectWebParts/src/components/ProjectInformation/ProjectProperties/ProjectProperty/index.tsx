import { DisplayMode } from '@microsoft/sp-core-library'
import { PropertyListItem } from 'pp365-shared-library'
import React, { FC } from 'react'
import { ProjectPropertyEdit } from './ProjectPropertyEdit'
import { IProjectPropertyProps } from './types'
import { useProjectProperty } from './useProjectProperty'

/**
 * Renders a project property's name and typed value (the shared read view of a field), or its
 * visibility editor.
 */
export const ProjectProperty: FC<IProjectPropertyProps> = (props) => {
  const { displayMode, phaseText } = useProjectProperty(props)
  switch (displayMode) {
    case DisplayMode.Edit: {
      return <ProjectPropertyEdit {...props} />
    }
    default: {
      return <PropertyListItem model={props.model} phaseText={phaseText} style={props.style} />
    }
  }
}

export * from './types'
