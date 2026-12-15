import { Badge, Tooltip } from '@fluentui/react-components'
import { LockClosedRegular } from '@fluentui/react-icons'
import strings from 'ProjectExtensionsStrings'
import { ContentConfig, IListColumn } from 'pp365-shared-library'
import React, { useMemo } from 'react'

/**
 * Builds list-content columns for the shared table, marking mandatory and previously added
 * configurations. Both wrap (`isMultiline`), as their text did, and sort as text. The same columns
 * while the keys are the same: new columns make the table size them again, and put back a width
 * the user dragged.
 */
export function useColumns(
  mandatoryKeys: Set<string>,
  addedKeys: Set<string> = new Set()
): IListColumn<ContentConfig>[] {
  const mandatoryKey = [...mandatoryKeys].sort().join('\n')
  const addedKey = [...addedKeys].sort().join('\n')
  return useMemo(() => {
    const mandatory = new Set(mandatoryKey ? mandatoryKey.split('\n') : [])
    const added = new Set(addedKey ? addedKey.split('\n') : [])
    return [
      {
        key: 'text',
        fieldName: 'text',
        name: strings.TitleLabel,
        minWidth: 150,
        maxWidth: 200,
        isMultiline: true,
        onRender: (item: ContentConfig) => (
          <span>
            {item.text}
            {mandatory.has(String(item.key)) && (
              <Tooltip content={strings.ContentConfigLockedTooltipText} relationship='label'>
                <span role='img' style={{ marginLeft: 6, display: 'inline-flex' }}>
                  <LockClosedRegular fontSize={12} />
                </span>
              </Tooltip>
            )}
            {added.has(String(item.key)) && (
              <Badge appearance='tint' color='informative' size='small' style={{ marginLeft: 6 }}>
                {strings.ContentConfigAddedText}
              </Badge>
            )}
          </span>
        )
      },
      {
        key: 'subText',
        fieldName: 'subText',
        name: strings.DescriptionLabel,
        minWidth: 250,
        maxWidth: 400,
        isMultiline: true
      }
    ]
  }, [mandatoryKey, addedKey])
}
