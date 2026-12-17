import { Avatar, AvatarProps, Link, TableCellLayout } from '@fluentui/react-components'
import { GlobeLocationFilled, TagMultipleFilled } from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import {
  OverflowTagMenu,
  PhaseArrowFilled,
  ProjectListModel,
  ProjectLogo
} from 'pp365-shared-library'
import React, { useContext } from 'react'
import _ from 'underscore'
import { getFieldOptionKey } from '../getFieldOptionKey'
import { ProjectMenu } from '../ProjectMenu'
import styles from './List.module.scss'
import { ListContext } from './context'
import { IListColumn } from './types'

/**
 * A person's picture beside the name the cell shows: hidden, or the name is read twice, and
 * without the `role` the data adapter gives the person (the field's internal name), which was
 * spread onto the picture as its ARIA role (axe's critical `aria-roles`).
 */
function person(user: AvatarProps | undefined): AvatarProps {
  const { role: _field, ...avatar } = user ?? {}
  return { ...avatar, 'aria-hidden': true }
}

/** Build sortable project columns and hide metadata disabled by the caller. */
export const useColumns = (): IListColumn[] => {
  const context = useContext(ListContext)

  const getField = (item: any, field: string) => {
    if (!field || !item?.data) return []
    const fieldValue = item.data[field]
    let values: string[] = []
    if (typeof fieldValue === 'string') {
      values = fieldValue.split(';')
    } else {
      values = []
    }

    if (!values.length || (values.length === 1 && values[0] === '')) {
      const textValue = item.data[`${field}Text`]
      values = textValue ? textValue.split(';') : []
    }

    return values.length ? values : []
  }

  const columnKeys = _.map(context.projectColumns, (col) => ({ key: col.internalName }))

  // A text field, as the web part's defaults are (`GtProjectServiceAreaText`), is its column's.
  const findColumn = (field?: string) => {
    const internalName = getFieldOptionKey(field, columnKeys)
    return _.find(
      context.projectColumns,
      (col) => col.internalName === internalName || col.fieldName === field
    )
  }

  const primaryUserRole =
    findColumn(context.primaryUserField)?.name || strings.PrimaryUserFieldLabel

  const secondaryUserRole =
    findColumn(context.secondaryUserField)?.name || strings.SecondaryUserFieldLabel

  const primaryField = findColumn(context.primaryField)?.name || strings.PrimaryFieldLabel

  const secondaryField = findColumn(context.secondaryField)?.name || strings.SecondaryFieldLabel

  const shouldDisplay = context.shouldDisplay ?? (() => true)

  const allColumns: IListColumn[] = [
    {
      columnId: 'logo',
      defaultWidth: 48,
      minWidth: 48,
      compare: () => null,
      renderHeaderCell: () => null,
      renderCell: (item) => {
        // The logo beside the title's link: hidden, or the project is read twice.
        return (
          <div aria-hidden>
            <ProjectLogo
              title={item.title}
              url={item.url}
              renderMode='list'
              size={context.size !== 'medium' ? '32px' : '48px'}
              fallbackImageUrl={item.templateImageUrl}
            />
          </div>
        )
      }
    },
    {
      columnId: 'title',
      defaultWidth: 280,
      compare: (a, b) => {
        return (a.title ?? '').localeCompare(b.title ?? '')
      },
      renderHeaderCell: () => {
        return strings.TitleLabel
      },
      renderCell: (item) => {
        return (
          <TableCellLayout truncate title={item.title}>
            {item.hasUserAccess ? (
              <Link href={item.url} target='_blank' title={item.title}>
                {item.title}
              </Link>
            ) : (
              <>{item.title}</>
            )}
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'phase',
      defaultWidth: 100,
      compare: (a, b) => {
        return (a.phase || '').localeCompare(b.phase || '')
      },
      renderHeaderCell: () => {
        return strings.PhaseLabel
      },
      renderCell: (item) => {
        // A site that awaits the setup has no phase yet: its cell says so, in plain text.
        if (item.isAwaitingSetup) {
          return (
            <TableCellLayout truncate title={strings.AwaitingSetupLabel}>
              {strings.AwaitingSetupLabel}
            </TableCellLayout>
          )
        }
        return (
          <TableCellLayout truncate content={{ className: styles.tagCell }}>
            {/* A tag as the fields beside it, with the phase selector's arrow for its icon. */}
            <OverflowTagMenu
              tags={item.phase ? [item.phase] : []}
              icon={PhaseArrowFilled}
              hidden={!item.phase}
            />
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'primaryField',
      defaultWidth: 180,
      compare: () => {
        return -1
      },
      renderHeaderCell: () => {
        return primaryField
      },
      renderCell: (item) => {
        const tags = getField(item, context.primaryField)
        return (
          <TableCellLayout truncate content={{ className: styles.tagCell }}>
            {/* Unnamed: the column's header names the tags, and a cell is read by the name of a
                list in it, «Prosjekttype» instead of «Anlegg» (prosjektportalen365-testing#137). */}
            <OverflowTagMenu
              tags={tags}
              icon={GlobeLocationFilled}
              hidden={!tags.length}
              isTagPreview={true}
            />
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'secondaryField',
      defaultWidth: 180,
      compare: () => {
        return -1
      },
      renderHeaderCell: () => {
        return secondaryField
      },
      renderCell: (item) => {
        const tags = getField(item, context.secondaryField)
        return (
          <TableCellLayout truncate content={{ className: styles.tagCell }}>
            <OverflowTagMenu
              tags={tags}
              icon={TagMultipleFilled}
              hidden={!tags.length}
              isTagPreview={true}
            />
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'primaryUserRole',
      defaultWidth: 180,
      compare: (a, b) => {
        return (a.primaryUser?.name ?? '').localeCompare(b.primaryUser?.name ?? '')
      },
      renderHeaderCell: () => {
        return primaryUserRole
      },
      renderCell: (item) => {
        return (
          <TableCellLayout
            truncate
            title={`${primaryUserRole}: ${item.primaryUser?.name ?? strings.NotSet}`}
          >
            <Avatar size={context.size !== 'medium' ? 24 : 32} {...person(item.primaryUser)} />{' '}
            {item.primaryUser?.name}
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'secondaryUserRole',
      defaultWidth: 180,
      compare: (a, b) => {
        return (a.secondaryUser?.name ?? '').localeCompare(b.secondaryUser?.name ?? '')
      },
      renderHeaderCell: () => {
        return secondaryUserRole
      },
      renderCell: (item) => {
        return (
          <TableCellLayout
            truncate
            title={`${secondaryUserRole}: ${item.secondaryUser?.name ?? strings.NotSet}`}
          >
            <Avatar size={context.size !== 'medium' ? 24 : 32} {...person(item.secondaryUser)} />{' '}
            {item.secondaryUser?.name}
          </TableCellLayout>
        )
      }
    },
    {
      columnId: 'actions',
      defaultWidth: 40,
      minWidth: 40,
      compare: () => {
        return -1
      },
      renderHeaderCell: () => {
        return null
      },
      renderCell: (item) => {
        // The quick links lead to pages the setup has not made yet.
        if (item.isAwaitingSetup) return null
        return (
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <ProjectMenu
              project={item}
              context={context}
              size={context.size !== 'medium' ? 'small' : 'medium'}
            />
          </div>
        )
      }
    }
  ]

  const metadataKeyByColumnId: Record<string, string> = {
    phase: 'ProjectPhase',
    primaryField: 'PrimaryField',
    secondaryField: 'SecondaryField',
    primaryUserRole: 'PrimaryUserField',
    secondaryUserRole: 'SecondaryUserField'
  }

  return allColumns
    .filter((col) => {
      const metadataKey = metadataKeyByColumnId[col.columnId as string]
      return metadataKey ? shouldDisplay(metadataKey) : true
    })
    .map((col) =>
      // A column whose `compare` takes no items is one the list does not sort by: the grid reads
      // that from the function's length, and gives its header no sort button. Such a column is
      // passed on as it is. Wrapped like the others, the logo's and the menu's headers became sort
      // buttons with no name, and the two fields' became buttons that sorted by nothing.
      col.compare.length === 0
        ? col
        : {
            ...col,
            // The grid sorts the rows itself: a site that awaits the setup sorts ahead of the
            // projects by any column, so it is first in the ascending order the list opens with.
            compare: (a: ProjectListModel, b: ProjectListModel) => {
              if (!!a.isAwaitingSetup !== !!b.isAwaitingSetup) return a.isAwaitingSetup ? -1 : 1
              return col.compare(a, b)
            }
          }
    )
}
