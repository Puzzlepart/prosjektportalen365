import { Tooltip } from '@fluentui/react-components'
import { LockClosedRegular } from '@fluentui/react-icons'
import strings from 'ProjectExtensionsStrings'
import { IListColumn, ProjectExtension } from 'pp365-shared-library'
import React, { useMemo } from 'react'

/**
 * Builds extension columns for the shared table, marking additions that the selected template
 * requires. Both wrap (`isMultiline`), as their text did, and sort as text. The same columns
 * while the keys are the same: new columns make the table size them again, and put back a width
 * the user dragged.
 */
export function useColumns(mandatoryKeys: Set<string>): IListColumn<ProjectExtension>[] {
  const mandatoryKey = [...mandatoryKeys].sort().join('\n')
  return useMemo(() => {
    const mandatory = new Set(mandatoryKey ? mandatoryKey.split('\n') : [])
    return [
      {
        key: 'text',
        fieldName: 'text',
        name: strings.TitleLabel,
        minWidth: 150,
        maxWidth: 200,
        isMultiline: true,
        onRender: (item: ProjectExtension) => (
          <span>
            {item.text}
            {mandatory.has(String(item.key)) && (
              <Tooltip content={strings.ExtensionLockedTooltipText} relationship='label'>
                <span role='img' style={{ marginLeft: 6, display: 'inline-flex' }}>
                  <LockClosedRegular fontSize={12} />
                </span>
              </Tooltip>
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
  }, [mandatoryKey])
}
