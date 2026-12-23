import { Badge } from '@fluentui/react-components'
import strings from 'ProjectExtensionsStrings'
import { ContentConfig, IListColumn } from 'pp365-shared-library'
import React, { useMemo } from 'react'
import { LockedMark } from '../LockedMark'
import { inTemplateColumn } from '../templateColumn'
import { contentTypeName } from './contentConfigText'

/**
 * Builds list-content columns for the shared table, marking mandatory and previously added
 * configurations: the title and the description, which wrap (`isMultiline`), as their text did,
 * whether the selected template sets the configuration («Angitt i mal»), and the content type;
 * the list can group by the last two. The same columns
 * while the keys are the same: new columns make the table size them again, and put back a width
 * the user dragged.
 */
export function useColumns(
  mandatoryKeys: Set<string>,
  addedKeys: Set<string> = new Set(),
  templateKeys: Set<string> = new Set()
): IListColumn<ContentConfig>[] {
  const mandatoryKey = [...mandatoryKeys].sort().join('\n')
  const addedKey = [...addedKeys].sort().join('\n')
  const templateKey = [...templateKeys].sort().join('\n')
  return useMemo(() => {
    const mandatory = new Set(mandatoryKey ? mandatoryKey.split('\n') : [])
    const added = new Set(addedKey ? addedKey.split('\n') : [])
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
        onRender: (item: ContentConfig) => (
          <span>
            {item.text}
            {mandatory.has(String(item.key)) && (
              <LockedMark label={strings.ContentConfigLockedTooltipText} />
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
        // The dialog's added width goes to the description.
        maxWidth: 700,
        isMultiline: true,
        data: { type: 'Note' }
      },
      inTemplateColumn<ContentConfig>(inTemplate),
      {
        key: 'contentType',
        fieldName: 'contentType',
        name: strings.ContentTypeLabel,
        minWidth: 130,
        maxWidth: 160,
        // «Listeinnhold», «Planneroppgaver» or «Tidslinjeelementer»: the list groups by it.
        data: { type: 'Text', isGroupable: true },
        onRender: (item: ContentConfig) => contentTypeName(item)
      }
    ]
  }, [mandatoryKey, addedKey, templateKey])
}
