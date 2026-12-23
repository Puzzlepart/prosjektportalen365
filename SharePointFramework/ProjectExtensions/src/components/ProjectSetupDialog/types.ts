import {
  CloudContentConfig,
  CloudProjectExtension,
  CloudTemplatePackage,
  ContentConfig,
  ItemFieldValues,
  ProjectExtension,
  ProjectTemplate
} from 'pp365-shared-library'
import { IProjectSetupData, ProjectSetupValidation } from 'extensions/projectSetup/types'
import { FC, HTMLProps } from 'react'
import { IBaseDialogProps } from '../@BaseDialog/types'

/** Downloaded cloud package and its selectable extensions and list-content configurations. */
export interface IResolvedCloudTemplate {
  templateId: number
  package: CloudTemplatePackage
  extensions: CloudProjectExtension[]
  contentConfig: CloudContentConfig[]
}

interface ITemplateSelectDialogSectionProps extends HTMLProps<HTMLDivElement> {}

/** Setup section accepting standard container attributes. */
export type ProjectSetupDialogSectionComponent = FC<ITemplateSelectDialogSectionProps>

/**
 * A tab of the setup's configuration: the extensions or the list content.
 */
export type ProjectSetupConfigTab = 'extensions' | 'contentConfig'

/**
 * A tab of the setup: a configuration tab, or the project's data found on the hub.
 */
export type ProjectSetupTab = ProjectSetupConfigTab | 'projectData'

/** Available setup data, validation and submission handling for the wizard. */
export interface IProjectSetupDialogProps extends IBaseDialogProps {
  data: IProjectSetupData

  onSubmit: (data: IProjectSetupDialogState) => void

  tasks?: string[]

  validation?: ProjectSetupValidation
}

/** Setup selections and asynchronous cloud-template resolution state. */
export interface IProjectSetupDialogState {
  selectedTemplate?: ProjectTemplate

  selectedExtensions?: ProjectExtension[]

  selectedContentConfig?: ContentConfig[]

  /**
   * Resolved cloud template artifacts, set once the selected template's
   * `.pppkg` has been downloaded. `undefined` for local/imported templates.
   */
  resolvedCloudTemplate?: IResolvedCloudTemplate

  isResolvingCloudTemplate?: boolean

  cloudTemplateError?: string

  /**
   * The project's row in the hub's Prosjektdata, which the setup fills the project information
   * from. Among the setup's data when the row was found as the setup started; in the dialog's
   * state once the row has been edited in the dialog, so the setup uses the edited values.
   */
  projectData?: ItemFieldValues
}
