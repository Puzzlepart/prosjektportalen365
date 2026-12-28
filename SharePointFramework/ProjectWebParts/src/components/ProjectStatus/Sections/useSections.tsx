import { stringIsNullOrEmpty } from '@pnp/core'
import { SectionModel, SectionType } from 'pp365-shared-library/lib/models'
import { useProjectStatusContext } from '../context'
import { sectionContainsScopeTokens } from './scopeTokens'

/**
 * Component logic hook for `Sections`. Returns the sections that have
 * displayable content and are configured to show, filtering against
 * the currently selected status report and project properties. The summary
 * needs no content of its own, as it holds the project information and the
 * other sections' statuses. Sections
 * whose configuration contains scope tokens (`{scope}`/`{scopeLabel}`) are
 * scoped to a report series ("delprosjekt") and are hidden for the default
 * series.
 */
export function useSections() {
  const context = useProjectStatusContext()
  const { data, isDataLoaded, selectedReport, selectedScope } = context.state
  if (!isDataLoaded) return data.sections
  const hasSelectedScope = !stringIsNullOrEmpty((selectedScope ?? '').trim())

  const sectionHasContent = (section: SectionModel): boolean => {
    // A project's status content type may hide `GtOverallStatus`, which leaves it empty.
    if (section.type === SectionType.SummarySection) return !!selectedReport

    const { value, comment } = selectedReport?.getStatusValue(section.fieldName) ?? {}
    if (!stringIsNullOrEmpty(value) || !stringIsNullOrEmpty(comment)) return true

    if (section.type === SectionType.ProjectPropertiesSection && section.viewFields?.length > 0) {
      const fieldValuesAsText = {
        ...selectedReport?.fieldValues?.['_fieldValuesAsText']
      }
      return section.viewFields.some(
        (fieldName) => !stringIsNullOrEmpty(fieldValuesAsText?.[fieldName])
      )
    }

    return false
  }

  return data.sections
    .filter((sec) => !sectionContainsScopeTokens(sec) || hasSelectedScope)
    .filter((sec) => sectionHasContent(sec))
    .filter((sec) => sec.showAsSection || sec.type === SectionType.SummarySection)
}
