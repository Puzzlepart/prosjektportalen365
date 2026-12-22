import { Logger, LogLevel } from '@pnp/logging'
import { SPDataAdapter } from 'data'
import { ProjectTemplate } from 'pp365-shared-library'
import { IProjectDataProperties } from 'pp365-shared-library/lib/data'
import resource from 'SharedResources'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NO_TEMPLATE_ID } from '../../../extensions/projectSetup/constants'
import { getTemplateParameters } from '../../../extensions/projectSetup/packageTemplate'
import { IProjectSetupDialogState } from '../types'
import { shownProjectDataFields } from './projectDataFields'
import { IUnusedProjectData } from './types'

/** The fields a project set up with a template takes from the project's data. */
interface ITemplateFields {
  templateId: ProjectTemplate['id']

  /** Not set when they could not be read */
  fieldNames?: string[]
}

/**
 * Finds what of the project's data the setup leaves out with the template chosen: the project
 * takes the fields of the template's content type, and a value in any other field is lost without
 * a word. Compares the fields, not the content types: many templates have a content type of their
 * own with the same fields. Nothing is said until the template's fields are read, nor when they
 * cannot be: the setup itself tells of a template it cannot read.
 *
 * @param state The dialog's state: the template chosen, and its package when it is a cloud template
 * @param data The project's row, once read
 */
export function useUnusedProjectData(
  state: Pick<IProjectSetupDialogState, 'selectedTemplate' | 'resolvedCloudTemplate'>,
  data: IProjectDataProperties | undefined
): IUnusedProjectData | undefined {
  const { selectedTemplate: template, resolvedCloudTemplate } = state
  const [templateFields, setTemplateFields] = useState<ITemplateFields>()
  const read = useRef(new Map<ProjectTemplate['id'], ITemplateFields>())
  const hasData = !!data
  const isNoTemplate = template?.id === NO_TEMPLATE_ID
  const cloudPackage =
    resolvedCloudTemplate?.templateId === template?.id ? resolvedCloudTemplate?.package : undefined
  // A cloud template's content type is in its package, which the dialog is reading.
  const isWaiting = !!template?.isCloudTemplate && !cloudPackage

  useEffect(() => {
    if (!hasData || !template || isNoTemplate || isWaiting) return
    if (read.current.has(template.id)) {
      setTemplateFields(read.current.get(template.id))
      return
    }
    let cancelled = false
    void (async () => {
      let fieldNames: string[]
      try {
        const parameters = await getTemplateParameters(template, {
          hubWeb: SPDataAdapter.portalDataService.web,
          libraryTitle: resource.Lists_TemplateLibrary_Title,
          cloudPackage
        })
        fieldNames = await SPDataAdapter.getMappedProjectFieldNames(
          parameters.ProjectContentTypeId,
          parameters.CustomSiteFields
        )
      } catch (error) {
        Logger.log({
          message: `(useUnusedProjectData) Could not read the fields of ${template.text}: ${error?.message}`,
          level: LogLevel.Warning
        })
      }
      const fields = { templateId: template.id, fieldNames }
      if (fieldNames) read.current.set(template.id, fields)
      if (!cancelled) setTemplateFields(fields)
    })()
    return () => {
      cancelled = true
    }
  }, [hasData, template?.id, isNoTemplate, isWaiting])

  return useMemo(() => {
    if (!data || !template) return undefined
    if (isNoTemplate) return { isAll: true, fieldNames: [], templateName: template.text }
    if (templateFields?.templateId !== template.id || !templateFields.fieldNames) return undefined
    const fieldNames = shownProjectDataFields(data.fields)
      .filter((field) => !templateFields.fieldNames.includes(field.internalName))
      .map((field) => field.displayName)
    if (fieldNames.length === 0) return undefined
    return { isAll: false, fieldNames, templateName: template.text }
  }, [data, template, isNoTemplate, templateFields])
}
