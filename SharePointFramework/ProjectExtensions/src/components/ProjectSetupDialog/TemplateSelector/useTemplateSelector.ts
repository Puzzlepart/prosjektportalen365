import { useAnnounce } from '@fluentui/react-components'
import { Logger, LogLevel } from '@pnp/logging'
import strings from 'ProjectExtensionsStrings'
import { useEffect, useMemo, useRef, useState } from 'react'
import { isEmpty } from 'underscore'
import { ProjectSetupValidation } from '../../../extensions/projectSetup/types'
import { useProjectSetupDialogContext } from '../context'
import {
  ON_CLOUD_TEMPLATE_ERROR,
  ON_CLOUD_TEMPLATE_RESOLVED,
  ON_CLOUD_TEMPLATE_RESOLVING,
  ON_TEMPLATE_CHANGED
} from '../reducer'
import { createNoTemplateOption } from '../../../extensions/projectSetup/noTemplate'
import { resolveCloudTemplate } from '../resolveCloudTemplate'
import { TemplateSelectorMode } from './types'
import { format } from 'pp365-shared-library'
import { trackError } from 'pp365-shared-library/lib/telemetry'

/** Manages template search and selection, resolving cloud packages with status announcements. */
export function useTemplateSelector() {
  const context = useProjectSetupDialogContext()
  const hasExistingTemplate = context.props.data.hasExistingTemplate

  const initialMode: TemplateSelectorMode = hasExistingTemplate ? 'notemplate' : 'selecttemplate'
  const [mode, setMode] = useState<TemplateSelectorMode>(initialMode)
  const [query, setQuery] = useState<string>('')

  const defaultTemplate = (() => {
    const [def] = context.props.data.templates.filter((t) => t.isDefault)
    return def || context.props.data.templates[0]
  })()

  // A site locked to a hidden template still shows it, or the selector would be empty and editable.
  const templates = context.props.data.templates
    .filter((t) => !t.hidden || t.isLocked)
    .sort((a, b) => a.text.localeCompare(b.text, 'nb'))
  const selectedTemplate = context.state.selectedTemplate
  const isSingleTemplate = templates.length === 1

  const matchingTemplates = useMemo(() => {
    if (!query) return templates
    const lowerQuery = query.toLowerCase()
    return templates.filter(
      (t) =>
        t.text.toLowerCase().includes(lowerQuery) || t.subText?.toLowerCase().includes(lowerQuery)
    )
  }, [templates, query])

  const onModeChanged = (_: any, data: { value: string }) => {
    const newMode = data.value as TemplateSelectorMode
    setMode(newMode)
    if (newMode === 'notemplate') {
      context.dispatch(ON_TEMPLATE_CHANGED(createNoTemplateOption()))
    } else {
      if (defaultTemplate) {
        context.dispatch(ON_TEMPLATE_CHANGED(defaultTemplate))
      }
    }
  }

  const onTemplateSelect = (_: any, data: any) => {
    const templateId = data.optionValue
    const template = templates.find((t) => String(t.id) === templateId)
    if (template) {
      context.dispatch(ON_TEMPLATE_CHANGED(template))
    }
    setQuery('')
  }

  const onClearTemplate = () => {
    context.dispatch(ON_TEMPLATE_CHANGED(null))
    setQuery('')
  }

  const isCloudTemplate = !!selectedTemplate?.isCloudTemplate
  const isResolvingCloudTemplate = !!context.state.isResolvingCloudTemplate
  const cloudTemplateError = context.state.cloudTemplateError
  const cloudIncompatibleMessage =
    isCloudTemplate &&
    context.state.resolvedCloudTemplate?.package?.manifest?.cloudCompatible === false
      ? format(strings.CloudTemplateNotCompatibleWarning, selectedTemplate?.text)
      : undefined

  const { announce } = useAnnounce()
  // Ready when the template chosen has been read, not when the reading stops: choosing another
  // template stops it too, with nothing read.
  const isCloudTemplateResolved =
    isCloudTemplate && context.state.resolvedCloudTemplate?.templateId === selectedTemplate?.id
  const wasResolving = useRef(isResolvingCloudTemplate)
  const wasResolved = useRef(isCloudTemplateResolved)
  useEffect(() => {
    if (isResolvingCloudTemplate && !wasResolving.current) {
      announce(strings.CloudTemplateResolvingMessage, { polite: true })
    }
    wasResolving.current = isResolvingCloudTemplate
  }, [isResolvingCloudTemplate])
  useEffect(() => {
    if (isCloudTemplateResolved && !wasResolved.current) {
      announce(strings.CloudTemplateResolved, { polite: true })
    }
    wasResolved.current = isCloudTemplateResolved
  }, [isCloudTemplateResolved])

  useEffect(() => {
    if (!selectedTemplate?.isCloudTemplate) return
    if (context.state.resolvedCloudTemplate?.templateId === selectedTemplate.id) return
    if (context.state.isResolvingCloudTemplate) return
    let cancelled = false
    void (async () => {
      context.dispatch(ON_CLOUD_TEMPLATE_RESOLVING())
      try {
        const resolved = await resolveCloudTemplate(selectedTemplate)
        if (!cancelled) context.dispatch(ON_CLOUD_TEMPLATE_RESOLVED(resolved))
      } catch (error) {
        Logger.log({
          message: `(useTemplateSelector) resolveCloudTemplate failed: ${error?.message}`,
          level: LogLevel.Error
        })
        if (!cancelled) {
          // The wizard is a React root of its own, so the setup's alias is given here. Counted
          // with the message it is told in: a template the user has left is told nowhere.
          trackError('ProjectSetup', error)
          context.dispatch(ON_CLOUD_TEMPLATE_ERROR(strings.CloudTemplateResolveErrorMessage))
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [selectedTemplate?.id])

  const templateHasExtensions = !isEmpty(selectedTemplate?.extensions)
  const templateHasContentConfig = !isEmpty(selectedTemplate?.contentConfig)

  const validationMessage =
    templateHasExtensions || templateHasContentConfig
      ? format(
          strings.TemplateConfigMessage,
          selectedTemplate?.text,
          [
            templateHasExtensions && strings.ExtensionsSectionHeaderText,
            templateHasContentConfig && strings.ContentConfigSectionHeaderText
          ]
            .filter(Boolean)
            .join(strings.TemplateConfigConjunction)
            .toLowerCase()
        )
      : undefined

  const showPlannerWarning = context.props.validation === ProjectSetupValidation.UserNotGroupMember

  return {
    mode,
    hasExistingTemplate,
    templates,
    matchingTemplates,
    query,
    selectedTemplate,
    isSingleTemplate,
    validationMessage,
    showPlannerWarning,
    isCloudTemplate,
    isResolvingCloudTemplate,
    cloudTemplateError,
    cloudIncompatibleMessage,
    onModeChanged,
    onTemplateSelect,
    onClearTemplate,
    setQuery
  }
}
