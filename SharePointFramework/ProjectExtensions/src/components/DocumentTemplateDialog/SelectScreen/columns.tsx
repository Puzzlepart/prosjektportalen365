import { FileTypeIcon, IListColumn, getId } from 'pp365-shared-library'
import { TemplateItem } from 'models'
import * as ProjectExtensionsStrings from 'ProjectExtensionsStrings'
import React from 'react'
import { FolderLink } from '../FolderLink'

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
      minWidth: 200,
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
      key: getId('description'),
      fieldName: 'description',
      name: ProjectExtensionsStrings.DescriptionLabel,
      minWidth: 200,
      isResizable: true
    },
    {
      key: getId('phase'),
      fieldName: 'phase',
      name: ProjectExtensionsStrings.PhaseLabel,
      minWidth: 100
    },
    {
      key: getId('modified'),
      fieldName: 'modified',
      name: ProjectExtensionsStrings.ModifiedLabel,
      minWidth: 150
    }
  ] as IListColumn[]
