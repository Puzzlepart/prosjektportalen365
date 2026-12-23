import { FileTypeIcon, IListColumn, getId } from 'pp365-shared-library'
import { TemplateItem } from 'models'
import * as ProjectExtensionsStrings from 'ProjectExtensionsStrings'
import React from 'react'
import { FolderLink } from '../FolderLink'
import { templateType } from './templateText'

/** Creates template metadata columns with links for navigating folders. */
export default ({ setFolder }: { setFolder: (folder: TemplateItem) => void }) =>
  [
    {
      key: getId('icon'),
      fieldName: 'icon',
      name: null,
      minWidth: 20,
      maxWidth: 20,
      // An icon's column, with nothing to name its handle by, keeps its width.
      isResizable: false,
      onRender: (item: TemplateItem) => <FileTypeIcon {...item.getFileTypeIconOptions()} />
    },
    {
      key: getId('name'),
      fieldName: 'name',
      name: ProjectExtensionsStrings.NameLabel,
      // The least widths, with each cell's 16 px of padding, the checks, a group's expander and
      // a scrollbar, fit the dialog's 850 px (800 for the table), so the table does not scroll
      // sideways, grouped or not.
      minWidth: 150,
      data: { type: 'Text' },
      onRender: (item: TemplateItem) => {
        if (item.isFolder) {
          return (
            <FolderLink
              name={item.name}
              url={item.serverRelativeUrl}
              onClick={() => setFolder(item)}
            />
          )
        }
        return item.name
      }
    },
    {
      key: getId('fileType'),
      fieldName: 'fileType',
      name: ProjectExtensionsStrings.TypeLabel,
      minWidth: 110,
      // The file's type, as the filter offers it: «Word-dokument», «Mappe».
      data: { type: 'Text', isGroupable: true },
      onRender: (item: TemplateItem) => templateType(item)
    },
    {
      key: getId('description'),
      fieldName: 'description',
      name: ProjectExtensionsStrings.DescriptionLabel,
      minWidth: 120,
      isResizable: true,
      data: { type: 'Note' }
    },
    {
      key: getId('phase'),
      fieldName: 'phase',
      name: ProjectExtensionsStrings.PhaseLabel,
      minWidth: 80,
      data: { type: 'Text', isGroupable: true }
    },
    {
      key: getId('modified'),
      fieldName: 'modified',
      name: ProjectExtensionsStrings.ModifiedLabel,
      minWidth: 130,
      data: { type: 'DateTime' }
    }
  ] as IListColumn[]
