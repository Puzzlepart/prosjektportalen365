import { useContext, useMemo, useState } from 'react'
import { SectionContext } from '../Sections/context'
import styles from './StatusElement.module.scss'
import { IStatusElementProps } from './types'
import { PositioningVirtualElement, useId } from '@fluentui/react-components'
import { format } from 'pp365-shared-library'
import * as strings from 'ProjectWebPartsStrings'

/**
 * Derives status icon presentation, truncates comments for the selected display mode, and places
 * the tooltip that shows the whole status.
 */
export function useStatusElement(props: IStatusElementProps) {
  const { headerProps } = useContext(SectionContext)
  let comment = headerProps.comment?.replace(/\n/g, '<br />')

  if (comment && props.truncateComment) {
    comment =
      comment.length > props.truncateComment
        ? comment.slice(0, props.truncateComment) + '...'
        : comment
  }

  const commentProps = {
    className: styles.comment,
    dangerouslySetInnerHTML: {
      __html: comment
    }
  }

  const useWrapper = !!props.truncateComment || props.iconsOnly

  // The tooltip is placed against a stand-in for its host with no clipping of its own. Placed
  // against the host, Fluent hid it as escaped from the summary section's cell, which clips its
  // content, and the summary never showed, under the pointer or on focus (#1814).
  const [tooltipHost, setTooltipHost] = useState<HTMLElement | null>(null)
  const tooltipTarget = useMemo<PositioningVirtualElement | undefined>(
    () =>
      tooltipHost
        ? { getBoundingClientRect: () => tooltipHost.getBoundingClientRect() }
        : undefined,
    [tooltipHost]
  )

  const fluentProviderId = useId('fp-status-element')
  const commentId = useId('status-element-comment')

  // The name of the icon shown alone: the section and its status, which the icon shows by its
  // colour only (WCAG 1.1.1).
  const iconName = headerProps.value
    ? format(strings.Aria.NameValueLabel, headerProps.label, headerProps.value)
    : headerProps.label

  return {
    commentProps,
    iconSize: props.iconSize ?? headerProps.iconSize,
    useWrapper,
    setTooltipHost,
    tooltipTarget,
    fluentProviderId,
    iconName,
    commentId,
    hasComment: !!comment
  } as const
}
