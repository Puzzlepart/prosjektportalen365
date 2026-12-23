import strings from 'ProjectExtensionsStrings'
import { IListColumn, ProjectExtension } from 'pp365-shared-library'
import React, { useMemo } from 'react'
import { LockedMark } from '../LockedMark'
import { inTemplateColumn } from '../templateColumn'

/**
 * Builds extension columns for the shared table, marking additions that the selected template
 * requires: the title and the description, which wrap (`isMultiline`), as their text did, and
 * whether the selected template sets the extension («Angitt i mal»), which the list groups by. The same columns
 * while the keys are the same: new columns make the table size them again, and put back a width
 * the user dragged.
 */
export function useColumns(
  mandatoryKeys: Set<string>,
  templateKeys: Set<string> = new Set()
): IListColumn<ProjectExtension>[] {
  const mandatoryKey = [...mandatoryKeys].sort().join('\n')
  const templateKey = [...templateKeys].sort().join('\n')
  return useMemo(() => {
    const mandatory = new Set(mandatoryKey ? mandatoryKey.split('\n') : [])
    const inTemplate = new Set(templateKey ? templateKey.split('\n') : [])
    return [
      {
        key: 'text',
        fieldName: 'text',
        name: strings.TitleLabel,
        minWidth: 150,
        maxWidth: 220,
        isMultiline: true,
        data: { type: 'Text' },
        onRender: (item: ProjectExtension) => (
          <span>
            {item.text}
            {mandatory.has(String(item.key)) && (
              <LockedMark label={strings.ExtensionLockedTooltipText} />
            )}
          </span>
        )
      },
      {
        key: 'subText',
        fieldName: 'subText',
        name: strings.DescriptionLabel,
        minWidth: 250,
        // The dialog's added width goes to the description.
        maxWidth: 800,
        isMultiline: true,
        data: { type: 'Note' }
      },
      inTemplateColumn<ProjectExtension>(inTemplate)
    ]
  }, [mandatoryKey, templateKey])
}
