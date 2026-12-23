import { format } from 'pp365-shared-library'
import * as strings from 'ProjectExtensionsStrings'
import { IUnusedProjectData } from '../ProjectDataSection/types'

/**
 * What the message says of the project data found: that the setup uses them, that some of the
 * values are left out with the template chosen, or that none are used without a template.
 *
 * @param unused What of the data the setup leaves out, if anything
 */
export function projectDataMessageText(unused?: IUnusedProjectData): string {
  if (!unused) return strings.ProjectDataFoundMessage
  return unused.isAll
    ? strings.ProjectDataNoTemplateMessage
    : format(strings.ProjectDataSomeUnusedMessage, unused.templateName)
}
