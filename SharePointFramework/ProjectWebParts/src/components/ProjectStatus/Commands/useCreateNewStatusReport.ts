import strings from 'ProjectWebPartsStrings'
import { ItemFieldValue, buildScopedSiteId, format, termValuesOf } from 'pp365-shared-library'
import { useProjectStatusContext } from '../context'
import { getScopeLabel, parseSubProjects } from '../parseSubProjects'
import { OPEN_PANEL } from '../reducer'
import resource from 'SharedResources'

/**
 * The value a new report is given of a field of the last report. A term field's value goes with
 * the names of its terms, from the report's text of the field: SharePoint keeps the `Label` a term
 * is written with as its name, and gives the term's number as its `Label` when it is read, so a
 * copy of the value as read would give the new report the number for a name. A term whose name is
 * not known is left out, for the user to choose.
 *
 * @param type The field's type (`TypeAsString`)
 * @param fieldValue The last report's value and text of the field
 */
export function copyFieldValue(type: string, fieldValue?: ItemFieldValue): any {
  // `ItemFieldValues.get` gives null for a field the report does not have.
  const { value, valueAsText } = fieldValue ?? {}
  if (type !== 'TaxonomyFieldType' && type !== 'TaxonomyFieldTypeMulti') return value
  const terms = termValuesOf(value)
  const names = typeof valueAsText === 'string' ? valueAsText.split(';').map((n) => n.trim()) : []
  if (terms.length === 0 || names.length !== terms.length) return undefined
  if (terms.some((term, i) => !names[i] || names[i] === String(term.WssId))) return undefined
  const named = terms.map((term, i) => ({ ...term, Label: names[i] }))
  if (Array.isArray(value)) return named
  if (Array.isArray(value?.results)) return { ...value, results: named }
  return named[0]
}

/** Opens a new report initialized from the current series and editable fields. */
export function useCreateNewStatusReport() {
  const { state, dispatch, props } = useProjectStatusContext()
  const [lastReport] = state.data.reports

  /**
   * Get the report fields that are not read-only and not the
   * `GtSectionDataJson` or `GtLastReportDate` fields.
   */
  const reportFields = state.data.reportFields.filter(
    (field) =>
      !field.isReadOnly && !['GtSectionDataJson', 'GtLastReportDate'].includes(field.internalName)
  )

  /**
   * Creates a new status report with the given properties and passes the parameters to the edit status panel.
   * If there is a last report, it will use its field values for the new report (the report list is
   * already scoped to the selected report series). When a report scope ("delprosjekt") is selected,
   * the scope key is appended to the project's existing site ID (`GtSiteId = {siteId}-{scopeKey}`)
   * so the report series can be distinguished from the project's other series.
   */
  const createNewStatusReport = async () => {
    const selectedScope = (state.selectedScope ?? '').trim()
    const scopeLabel = getScopeLabel(parseSubProjects(props.subProjects), selectedScope)
    let properties: Record<string, any> = {
      Title: selectedScope
        ? format(strings.NewStatusReportTitle, `${props.webTitle} – ${scopeLabel}`)
        : format(strings.NewStatusReportTitle, props.webTitle),
      GtSiteId: buildScopedSiteId(props.siteId, selectedScope),
      GtModerationStatus: resource.Choice_GtModerationStatus_Draft
    }
    if (lastReport?.fieldValues) {
      properties = reportFields.reduce((obj, field) => {
        const valueFieldName =
          field.type === 'User' || field.type === 'UserMulti'
            ? `${field.internalName}Id`
            : field.internalName
        const fieldValue = copyFieldValue(
          field.type,
          lastReport.fieldValues.get<ItemFieldValue>(valueFieldName)
        )
        if (fieldValue && !obj[valueFieldName]) obj[valueFieldName] = fieldValue
        return obj
      }, properties)
    }

    const statusContentId: string =
      state.data.properties.templateParameters?.ProjectStatusContentTypeId

    dispatch(
      OPEN_PANEL({
        name: 'EditStatusPanel',
        headerText: strings.NewStatusPanelTitle,
        reportProps: properties,
        contentId: statusContentId
      })
    )
  }

  return createNewStatusReport
}
